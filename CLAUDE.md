# TapCut — instructions for Claude

Someone has given you this repository and wants to review videos with it. TapCut (审片台) is a single-file review page by Starry Shen: `index.html`. There are two ways to give it to them. Pick the one that fits, tell them which you picked, and keep your reply short and in their language (the UI is Chinese).

## Option A: the hosted page (fastest, no setup)

Send them https://bystarryshen.github.io/tapcut/ — or https://bystarryshen.github.io/tapcut/?demo to open it with the example already loaded.

- They add a video with 添加视频 (or drag it in). Everything is stored in their browser only (IndexedDB); nothing is uploaded.
- If you can read their edit project (Premiere XML, FCPXML, CapCut/剪映 draft, SRT…), write a tracks JSON for them (format below), save it next to them (e.g. Desktop) and tell them to drag that file onto the page. The page's 导入轨道 button only shows instructions; it does not open a file picker.
- Comments stay in their browser. They can copy all comments from the ⋯ menu to send to you or an editor.

Use this when they just want to review a video themselves, or when you cannot publish Claude artifacts.

## Option B: a Claude artifact (Claude can read and resolve the comments)

Use this when they want you to act on the comments. It needs the artifact tools (publish, declare_capabilities, upload_asset, db_write).

1. Read `index.html` before publishing (it is someone else's code). It only loads Google Fonts and talks to nothing else.
2. Publish `index.html` unchanged as a new artifact, title `审片台`.
3. **Ask the person** before turning on capabilities, because the page stores data for them. Then declare:
   `{ db: {}, assets: {}, user: { scopes: ["profile"] }, ui: { claims: "all" }, desktop: {} }`
   (`desktop` lets them install it as a desktop app from the Claude desktop app; the installed app lists their local CapCut / 剪映 projects in 导入轨道 and imports one read-only. The page already carries the `claude-artifacts-manifest` tag asking for `full-access`, which the person approves on first use.)
   The page has no install button. When the person asks to install TapCut (安装 TapCut), you cannot install it yourself: tell them to open the artifact beside the chat in the Claude desktop app's main window (not a popped-out window, not the browser) and pick ⋯ → Install as app. If that item is missing, their Claude app is too old or their organization has desktop apps turned off; say so, and keep importing for them from the conversation meanwhile.
   (publish first, declare second).
4. In Claude mode the page has **no upload button**. You add each video:
   - Make a review copy under **32 MiB** (the per-asset limit), e.g. `ffmpeg -i in.mp4 -vf scale=-2:1024 -c:v libx264 -crf 28 -preset slow -c:a aac -b:a 96k -movflags +faststart review.mp4`.
   - `upload_asset` it, then `db_write` `videos/<id>` = `{ name, size, assetId, duration, createdAt }`.
5. Tracks (optional): `db_write` `edits/<same id>` = `{ data: JSON.stringify(tracksJson) }`. For large track files (over ~100 KB), upload the JSON as an asset and write `{ assetId }` instead.
6. Give them the artifact link. Their comments appear in `comments/*`.

### Comment documents (`comments/<id>`)

```
{ video, t, end, text, by: "me" | "claude", uid,
  status: "open" | "done" | "attention",
  target: { track, trackName, id, label, t0, t1 } | null,   // id "*" = the whole track
  att: [{ id, name }],                                       // screenshot asset ids
  replies: [{ by, text, at, att }], createdAt, updatedAt }
```

When they say “go read the comments” (去看审片台的留言): read every `open` comment, make the change, then update it to `status: "done"` and add a reply `{ by: "claude", text: "what you changed", at }`. If you need a decision from them, set `status: "attention"` and ask in a reply. When they reply, the page sets the comment back to `open` by itself.

A comment with `target.track === "_all"` or `target.id === "*"` is a suggestion about the tracks themselves (rename, split, merge, add, remove, reorder). Apply it by rewriting `edits/<videoId>`.

### Clips moved in the page (编辑轨道)

People can turn on 编辑轨道 and drag clips inside their own track (move, or trim either end). The page rewrites `edits/<videoId>` with the new `t0`/`t1`, keeps the first position in `orig: { t0, t1 }` on each changed clip, and sets `editedAt`. When asked to apply the review, treat every clip with `orig` as an instruction: move/trim that element in the real project to the new times, then delete its `orig` (and rewrite `edits/<videoId>`) so the page shows it as settled. A doc may be written as `{ assetId, data: "" }` when the track JSON is very large; read the asset in that case.

Sharing: with the default rules, only people with comment (interact) access or above can comment; view-only people can only watch.

## CapCut / 剪映 projects

If the person edits in CapCut or 剪映, build the tracks from their draft instead of writing them by hand:

```
node tools/capcut2tracks.mjs "~/Movies/CapCut/User Data/Projects/com.lveditor.draft/<project>" > tracks.json
```

(剪映: `~/Movies/JianyingPro/User Data/Projects/com.lveditor.draft/<project>`.) People ask for this in one sentence: 「把<本地文件路径>的 JSON 导入到 TapCut」 (the page's 导入轨道 button shows it). The path may be a CapCut/剪映 project folder, its `draft_info.json` / `draft_content.json`, or a ready tracks JSON (validate it against the format below). Usually there is no exported video in TapCut yet. Then:

- Claude artifact: if they named a video that exists, write the tracks to its `edits/<videoId>`. Otherwise create a project item, or reuse the one with the same `project`: `videos/<id>` = `{ name: <project name>, project: <project folder path>, size: 0, duration, createdAt }` with no `assetId`, and write `edits/<id>` = `{ data: JSON.stringify(tracks) }` (or `{ assetId, data: "" }` when it is large). The page shows its tracks and says the exported video is still missing. When they later say 「把成片接到 <name>」, upload the review copy and `db_write` the same `videos/<id>` with its `assetId`, `size` and `duration`; keep the id so comments and tracks stay. Replacing existing tracks drops any clip moves made in the page, so say so first if the current tracks have clips with `orig`.
- Hosted page (data lives in their browser): you cannot write to it. Save the tracks JSON as a file and tell them to drag it onto the page.

Newer 剪映 versions encrypt the draft; then ask for an SRT export instead.

Rules, because the draft is the person's live project:

- **Read only, except the write-back below.** Never write to, move or "clean up" anything in the draft folder or its media by any other means.
- **Keep every asset link.** Each clip carries `src: { path, name, type, matId, segId, in, out }` (compound clips also list `src.inner`). Keep `src` unchanged whenever you rewrite `edits/<videoId>`; never drop, shorten or "fix" a path, whether it is local, on an external drive or in Google Drive (`~/Library/CloudStorage/...`). The script marks `src.missing: true` when a file is not on disk right now; tell the person which ones, do not relink them yourself.

### Writing TapCut's changes back (「把审片台的改动写回 CapCut」)

The page's 导入 / 导出 panel shows this sentence. Clips moved or trimmed in 编辑轨道 carry `orig`; write them into the project with the tool, never by hand:

1. Get the video's tracks (`edits/<videoId>`, or the JSON file the hosted page gave them) into a file, e.g. `tracks.json`.
2. `node tools/tapcut2capcut.mjs tracks.json --dry-run` and show them the list it prints (and its 主轨磁吸 note if any).
3. Ask them to quit CapCut / 剪映 (the tool refuses while it runs; it would overwrite the change from memory). Then `node tools/tapcut2capcut.mjs tracks.json --out tracks.after.json`. It first copies the whole project folder to `~/Movies/CapCut/TapCut Backups/<project>/<time>/`, then changes only `target_timerange` of each segment `src.segId` (and, for a trim of video/audio, its `source_timerange` so the picture stays in sync). It keeps CapCut's identical copies (`draft_info.json.bak`, `template-2.tmp`) in step. Media paths, effects, text and keyframes are not touched.
4. Write `tracks.after.json` back to `edits/<videoId>` (its clips no longer have `orig`, so the page shows them as settled), and tell them the backup path.
5. If anything looks wrong: `node tools/tapcut2capcut.mjs --restore "<backup>" --draft "<project folder>"` (it backs up the current state first). `--backups "<project folder>"` lists the backups.

Clips the tool skips (deleted in CapCut, changed in CapCut since the import, or stretched past the end of their media) are listed; tell them. Magnet main track: when the project has 主轨磁吸 on, the import marks the main track `magnet: true` and TapCut's 编辑轨道 behaves like CapCut there (only trims; later clips follow, no gaps; a head trim keeps the clip's start and records it in `ht`). The write-back uses `ht` for the media in-point, so CapCut opens the project exactly as TapCut shows it. Tracks imported before this have no `magnet`; re-import to get it.

## Tracks JSON

See `example-tracks.json`.

```
{ duration, fps, source?, tracks: [ { id, name, kind, clips: [ { id, t0, t1, label, full?, speaker? } ] } ],
  transcriptFrom?: "<track id>" | transcript?: [ { t0, t1, text, sp? } ] }
```

- `t0`/`t1` are seconds in the finished video.
- `kind` sets the colour: `video` cobalt, `sub` grey, `text` acid lime, `gfx` violet, `pkg` sky blue, `audio` mint (from the By StarryShen brand palette). Set the real kind for each track (do not mark every track `text`). The page still gives every track its own colour: when a kind repeats or is missing it guesses from the track name, then picks the next free colour. An optional `color: "#rrggbb"` on a track overrides all of this.
- `source` is free text shown as where the tracks came from.
- Match tracks to the project: one track per real layer (A-roll, B-roll, subtitles, text stickers, info boards, packaging, SFX, BGM…). Leave out layers the video does not have, or keep them empty if the person expects them.

Credit: TapCut is made by Starry Shen — keep the "by Starry Shen" credit in the page.

## "发给剪辑" bar (comments don't wake a session)
Writing a comment does not notify any Claude session. The comments panel shows a yellow bar when there are open comments with no Claude reply yet ("N 条留言剪辑还没看到"); its button copies a ready-to-paste message for Starry to send to the editing session. It copies only comments not sent before (each comment id+updatedAt is remembered per video in localStorage), so after 16 were sent, a 17th new comment copies as 1. The message lists the merged time ranges the comments touch, so the editor re-renders only those segments. A comment counts as seen once its last reply is from `claude`, or it is marked done. So when you handle comments: reply under each one (`replies` with `by:'claude'`) and set `status:'done'` when fixed — that clears the bar.

## Live preview (实时预览)
If the edits JSON has `preview: {assetId}` (a clean base render: same cut and timing as the finished video, no burned-in subtitles / 花字 / text packaging), the player shows a 实时预览 button. In preview mode TapCut plays the clean base and draws every clip that has `text` (or `img`) on top, using `style` from the track and clip (x, y, size, color, stroke, strokeW, bg, weight, font, maxW, w). Edits made in 编辑轨道 show immediately. To set it up for a video: render the clean base once, upload it as an asset, and give the overlay clips their real text and approximate style.

## Send to Claude (not live yet)
The page has code for the `comments` capability's `sendToClaude` (a 发给 Claude toggle in the composer, and the 发给剪辑 bar sends instead of copying). It is NOT declared on the main artifact: in a test on 2026-12-16 the call succeeded but no local Claude Code session was woken, and `watch` only wakes cloud sessions. Without the capability the page falls back to the copy flow.
