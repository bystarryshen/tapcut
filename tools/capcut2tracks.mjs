#!/usr/bin/env node
// TapCut · by Starry Shen — convert a CapCut / 剪映 draft into TapCut tracks JSON.
// Usage: node tools/capcut2tracks.mjs "<project folder or draft_info.json>" > tracks.json
// Read-only: never writes to the draft. Each clip keeps its media path in clip.src.path;
// this script also marks src.missing = true when that file is not on disk right now.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const html = fs.readFileSync(path.join(here, '..', 'index.html'), 'utf8');
const a = html.indexOf('/* capcut import'), b = html.indexOf('async function importEdits(f){');
if (a < 0 || b < 0) { console.error('converter not found in index.html'); process.exit(2); }
const { isCapCut, capcutToTracks } = new Function(html.slice(a, b) + '\nreturn {isCapCut,capcutToTracks};')();

let arg = process.argv[2];
if (!arg) { console.error('usage: node tools/capcut2tracks.mjs <project folder | draft_info.json>'); process.exit(1); }
arg = arg.replace(/^~(?=\/|$)/, os.homedir());
let file = arg;
if (fs.statSync(arg).isDirectory()) {
  file = ['draft_info.json', 'draft_content.json'].map(n => path.join(arg, n)).find(p => fs.existsSync(p));
  if (!file) { console.error('no draft_info.json / draft_content.json in ' + arg); process.exit(1); }
}
let d;
try { d = JSON.parse(fs.readFileSync(file, 'utf8')); }
catch { console.error('cannot parse ' + file + ' (newer 剪映 versions encrypt the draft)'); process.exit(1); }
if (!isCapCut(d)) { console.error('not a CapCut / 剪映 draft: ' + file); process.exit(1); }
const E = capcutToTracks(d, path.basename(path.dirname(file)) + '/' + path.basename(file));
let missing = 0;
for (const t of E.tracks) for (const c of t.clips) {
  if (!c.src) continue;
  for (const z of c.src.inner || []) if (!fs.existsSync(z.path)) z.missing = true;
  const paths = c.src.inner ? c.src.inner.map(z => z.path) : c.src.path ? [c.src.path] : [];
  if (paths.some(p => !fs.existsSync(p))) { c.src.missing = true; missing++; }
}
E.capcut.draftPath = file;
process.stdout.write(JSON.stringify(E, null, 1) + '\n');
console.error(`${E.tracks.length} tracks, ${E.tracks.reduce((n, t) => n + t.clips.length, 0)} clips, ${E.duration}s` + (missing ? `, ${missing} clips point to media that is not on disk now` : ''));
