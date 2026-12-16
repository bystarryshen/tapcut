#!/usr/bin/env node
// TapCut · by Starry Shen — write clip moves/trims made in TapCut back into the CapCut / 剪映 project.
//
//   node tools/tapcut2capcut.mjs <tracks.json> [--draft <project folder>] [--out <updated tracks.json>] [--dry-run]
//   node tools/tapcut2capcut.mjs --restore <backup folder> --draft <project folder>
//   node tools/tapcut2capcut.mjs --backups <project folder>
//
// <tracks.json> is TapCut's track data for the video (edits/<videoId>). Every clip that was moved or
// trimmed in TapCut has `orig` and `src.segId`; only those segments' times are changed. Nothing else in
// the project is touched: media paths, effects, text and keyframes stay as they are.
// Before writing, the whole project folder is copied to "<CapCut or JianyingPro>/TapCut Backups/<project>/<time>".
// CapCut / 剪映 must be closed, or it would overwrite the change with what it has in memory.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execSync } from 'node:child_process';

const US = 1e6;
const home = p => p.replace(/^~(?=\/|$)/, os.homedir());
const args = process.argv.slice(2);
const opt = k => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const has = k => args.includes(k);
const die = (m, code = 1) => { console.error(m); process.exit(code); };
const stamp = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}-${p(d.getMinutes())}-${p(d.getSeconds())}`; };

function draftFile(dir) {
  const f = ['draft_info.json', 'draft_content.json'].map(n => path.join(dir, n)).find(p => fs.existsSync(p));
  if (!f) die('没有找到 draft_info.json / draft_content.json：' + dir);
  return f;
}
function backupRoot(projectDir) {
  // ~/Movies/CapCut/User Data/Projects/com.lveditor.draft/<p>  ->  ~/Movies/CapCut/TapCut Backups/<p>
  const m = projectDir.match(/^(.*?)\/User Data\/Projects\//);
  const base = m ? m[1] : path.dirname(path.dirname(projectDir));
  return path.join(base, 'TapCut Backups', path.basename(projectDir));
}
function editorRunning() {
  for (const n of ['CapCut', 'JianyingPro', 'VideoFusion-macOS']) {
    try { execSync(`pgrep -x "${n}"`, { stdio: 'ignore' }); return n; } catch { /* not running */ }
  }
  return null;
}
function backup(projectDir, label = '') {
  const dest = path.join(backupRoot(projectDir), stamp() + label);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.cpSync(projectDir, dest, { recursive: true, preserveTimestamps: true, verbatimSymlinks: true });
  const count = d => fs.readdirSync(d, { recursive: true }).length;
  if (count(dest) !== count(projectDir)) die('备份不完整，已停止，什么都没改：' + dest);
  return dest;
}

// ---- list backups ----
if (has('--backups')) {
  const dir = home(opt('--backups'));
  const root = backupRoot(dir);
  const list = fs.existsSync(root) ? fs.readdirSync(root).sort() : [];
  console.log(list.length ? list.map(n => path.join(root, n)).join('\n') : '还没有备份：' + root);
  process.exit(0);
}

// ---- restore ----
if (has('--restore')) {
  const src = home(opt('--restore')), dir = home(opt('--draft') || '');
  if (!dir) die('还原需要 --draft <工程文件夹>');
  if (!fs.existsSync(src)) die('找不到备份：' + src);
  const ed = editorRunning(); if (ed) die(`${ed} 还开着，先关掉再还原。`);
  const before = backup(dir, ' (还原前)');
  for (const n of fs.readdirSync(dir)) fs.rmSync(path.join(dir, n), { recursive: true, force: true });
  fs.cpSync(src, dir, { recursive: true, preserveTimestamps: true, verbatimSymlinks: true });
  console.error(`已还原：${dir}\n用的备份：${src}\n还原前的状态也备份在：${before}`);
  process.exit(0);
}

// ---- write back ----
const tracksPath = args.find(a => !a.startsWith('--') && args[args.indexOf(a) - 1] !== '--draft' && args[args.indexOf(a) - 1] !== '--out');
if (!tracksPath) die('usage: node tools/tapcut2capcut.mjs <tracks.json> [--draft <工程文件夹>] [--out <file>] [--dry-run]');
const E = JSON.parse(fs.readFileSync(home(tracksPath), 'utf8'));
const dir = home(opt('--draft') || (E.capcut?.draftPath ? path.dirname(E.capcut.draftPath) : ''));
if (!dir || !fs.existsSync(dir)) die('不知道工程在哪：用 --draft <工程文件夹> 指定');
const file = draftFile(dir);
const text = fs.readFileSync(file, 'utf8');
let d; try { d = JSON.parse(text); } catch { die('工程文件读不出来（新版剪映会加密），没法写回：' + file); }
if (E.capcut?.draftId && d.id && E.capcut.draftId !== d.id) console.error(`注意：工程 id 和导入时不一样（${E.capcut.draftId} → ${d.id}），按片段 id 对应。`);

const segs = new Map();
for (const t of d.tracks || []) for (const s of t.segments || []) segs.set(s.id, s);
const mats = new Map();
for (const arr of Object.values(d.materials || {})) if (Array.isArray(arr)) for (const m of arr) if (m && m.id) mats.set(m.id, m);

const changed = [], skipped = [];
for (const t of E.tracks || []) for (const c of t.clips || []) {
  if (!c.orig) continue;
  const segId = c.src?.segId || c.id, s = segs.get(segId);
  const name = `「${t.name} · ${c.label}」`;
  if (!s) { skipped.push(name + '：工程里找不到这个片段（可能在 CapCut 里删了）'); continue; }
  const tr = s.target_timerange, o0 = Math.round(c.orig.t0 * US), o1 = Math.round(c.orig.t1 * US);
  if (Math.abs(tr.start - o0) > 2000 || Math.abs(tr.start + tr.duration - o1) > 2000) {
    if (!has('--force')) { skipped.push(name + '：CapCut 里这个片段导入后又改过，没覆盖（加 --force 强制）'); continue; }
  }
  let n0 = Math.round(c.t0 * US), n1 = Math.round(c.t1 * US);
  if (n1 <= n0) { skipped.push(name + '：长度不对'); continue; }
  const trimmed = Math.abs((n1 - n0) - tr.duration) > 1000 || !!c.ht;   // TapCut rounds to 0.1 ms; a pure move keeps its exact length
  if (!trimmed) n1 = n0 + tr.duration;
  const next = { target: { start: n0, duration: n1 - n0 } };
  const sr = s.source_timerange;
  // A trim moves the media in/out with it (a plain move keeps it). `ht` is how far the head was trimmed in
  // TapCut since the import (a magnet main track trims the head without moving the clip's start).
  if (sr && trimmed) {
    const speed = s.speed || 1;
    const start = c.ht != null && c.src?.in != null ? (c.src.in + c.ht) * US * speed : sr.start + (n0 - tr.start) * speed;
    const src = { start: Math.round(start), duration: Math.round((n1 - n0) * speed) };
    const m = mats.get(s.material_id), len = m?.duration;
    if (src.start < 0 || (len && m.type !== 'photo' && src.start + src.duration > len + 1000)) {
      skipped.push(name + '：拉长到素材本身之外了，素材没那么长'); continue;
    }
    next.source = src;
  }
  changed.push({ name, s, next, c });
}

const mainTrack = (d.tracks || []).find(t => t.type === 'video' && !(t.flag & 2));
// With 主轨磁吸 on, CapCut closes any gap left on the main track when it opens the project.
const gapLeft = (() => { if (!d.config?.maintrack_adsorb || !mainTrack) return false;
  const ends = mainTrack.segments.map(s => { const x = changed.find(z => z.s === s); const r = x ? x.next.target : s.target_timerange; return [r.start, r.start + r.duration]; }).sort((a, b) => a[0] - b[0]);
  return ends.some((r, i) => i && r[0] - ends[i - 1][1] > 1000) || (ends[0] && ends[0][0] > 1000); })();
const magnetNote = gapLeft ? '\n注意：这个工程开着「主轨磁吸」，主轨上会留出空隙；CapCut 打开时会把空隙合上，后面的片段会往前挪。（在 TapCut 里重新导入这个工程，主轨就会跟 CapCut 一样磁吸。）' : '';
if (!changed.length) { console.error('没有要写回的改动。' + (skipped.length ? '\n跳过：\n  ' + skipped.join('\n  ') : '')); process.exit(skipped.length ? 3 : 0); }
const fmt = us => (us / US).toFixed(2) + 's';
const report = changed.map(({ name, s, next }) => `  ${name} ${fmt(s.target_timerange.start)}–${fmt(s.target_timerange.start + s.target_timerange.duration)} → ${fmt(next.target.start)}–${fmt(next.target.start + next.target.duration)}${next.source ? '（素材入点 ' + fmt(next.source.start) + '）' : ''}`).join('\n');
if (has('--dry-run')) { console.error('（只预览，没写）将改：\n' + report + magnetNote + (skipped.length ? '\n跳过：\n  ' + skipped.join('\n  ') : '')); process.exit(0); }

const ed = editorRunning(); if (ed) die(`${ed} 还开着：先关掉它再写回，不然它会用内存里的版本把改动盖掉。`);
const bk = backup(dir);

for (const { s, next, c } of changed) {
  s.target_timerange = next.target;
  if (next.source) s.source_timerange = next.source;
  if (c.src && next.source) { c.src.in = +(next.source.start / US).toFixed(4); c.src.out = +((next.source.start + next.source.duration) / US).toFixed(4); }
  delete c.orig; delete c.ht;
}
let end = 0; for (const t of d.tracks) for (const s of t.segments) end = Math.max(end, s.target_timerange.start + s.target_timerange.duration);
d.duration = end;
const out = JSON.stringify(d);
// CapCut keeps identical copies next to the draft and may recover from them; keep them in step.
const twins = ['draft_info.json.bak', 'template-2.tmp', 'draft_content.json.bak'].map(n => path.join(dir, n)).filter(p => p !== file && fs.existsSync(p) && fs.readFileSync(p, 'utf8') === text);
fs.writeFileSync(file, out);
for (const p of twins) fs.writeFileSync(p, out);
const metaP = path.join(dir, 'draft_meta_info.json');
if (fs.existsSync(metaP)) { try { const m = JSON.parse(fs.readFileSync(metaP, 'utf8')); m.tm_duration = end; m.tm_draft_modified = Date.now() * 1000; fs.writeFileSync(metaP, JSON.stringify(m)); } catch { /* leave meta as is */ } }

E.duration = +(end / US).toFixed(3);
E.capcut = { ...(E.capcut || {}), writtenBackAt: new Date().toISOString(), lastBackup: bk };
const outPath = opt('--out');
if (outPath) fs.writeFileSync(home(outPath), JSON.stringify(E)); else process.stdout.write(JSON.stringify(E) + '\n');
console.error(`写回了 ${changed.length} 个片段：\n${report}` + (skipped.length ? `\n跳过 ${skipped.length} 个：\n  ` + skipped.join('\n  ') : '') +
  magnetNote + `\n备份：${bk}\n出问题时还原：node tools/tapcut2capcut.mjs --restore "${bk}" --draft "${dir}"`);
