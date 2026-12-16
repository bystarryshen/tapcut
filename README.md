# TapCut · 审片台

一个在浏览器里用的**审片工具**：看片、在时间点或某个剪辑元素上留言、看文字稿，像 Frame.io，但只有一个 HTML 文件，不用装、不用注册。

**作者：[Starry Shen](https://github.com/bystarryshen)**

👉 **直接打开用：https://bystarryshen.github.io/tapcut/**　·　**先看示例：https://bystarryshen.github.io/tapcut/?demo**

![TapCut 审片台：视频、剪辑时间线、文字稿和留言](docs/screenshot.png)

<sub>截图用的是仓库里自带的示例视频和示例轨道（`demo.mp4`、`example-tracks.json`）。</sub>

---

## 能做什么

- **剪辑时间线**：视频下方按轨道显示剪辑结构（A-roll、字幕、花字、信息板、包装、SFX……轨道数量不限），可以缩放、上下左右滚动、拖动调整高度。
- **两种留言方式**
  - 暂停在某一帧留言，自动记下时间码；也可以标一段范围。
  - 在时间线上点某个块（比如一个花字），留言就针对这个元素，标签颜色跟轨道一样。
- **对轨道本身提意见**：点轨道名可以改名、拆分、合并、隐藏；「轨道 ▾」里可以建议新增、删掉、换顺序。
- **截图**：在留言框里直接 ⌘V 粘贴截图。
- **留言状态**：未完成 / 已完成 / 需要你决定；回复后自动回到未完成。支持筛选、排序、搜索。
- **文字稿**：跟着播放滚动，手动滚动后可以一键回到当前位置。
- **可调布局**：左右、文字稿和留言、时间线高度都可以拖动调整。
- 快捷键：空格播放、`,` `.` 逐帧、`←` `→` 跳秒、`C` 写留言、`N` `P` 上一条/下一条留言。

## 两种用法

### 1. 直接在浏览器里用（本地模式）

打开 https://bystarryshen.github.io/tapcut/ ，或者下载 `index.html` 双击打开。

- 第一次用可以点 **试试示例**，会加载一段示例视频、示例轨道和几条示例留言。
- 右上角 **添加视频** 选一个本地视频（或者直接拖进页面）。
- 有剪辑轨道的话，跟 Claude 说「把 XXXX 的 JSON 导入到 TapCut」（见下面）。没有也能直接按时间点留言。
- **所有东西只存在你这台电脑的这个浏览器里**（IndexedDB），不会上传到任何地方。换浏览器、清浏览器数据、无痕模式都会看不到。
- 想把留言发给剪辑师：留言列表右上角 ⋯ →「复制全部留言」。

### 2. 在 Claude 里用（团队 / 让 Claude 改片）

直接跟 Claude 说：「帮我用一下这个审片台：https://github.com/bystarryshen/tapcut」。

仓库里的 [`CLAUDE.md`](CLAUDE.md) 写好了给 Claude 看的步骤：它会先帮你判断用哪种方式——

- 只是自己看片留言：直接给你上面的网页链接，必要时帮你从剪辑工程生成轨道文件；
- 想让 Claude 按留言改片：把页面发布成你自己的 Claude artifact（会先问你能不能开数据存储），帮你压审片版、上传视频、接好轨道。之后你留言，跟它说「去看审片台的留言」，它会逐条处理，改好的标成已完成，有问题标「需要你决定」。


## 导入轨道（CapCut / 剪映工程或轨道 JSON）

跟 Claude 说一声：

> 把<这边写你本地的文件路径>的 JSON 导入到 TapCut

路径可以是 CapCut / 剪映的工程文件夹（里面的 `draft_info.json`，剪映有时叫 `draft_content.json`），也可以是一个轨道 JSON。页面右上角的 **导入轨道** 按钮会显示这句话，点「复制」就行。还没有成片视频也没关系：视频列表里会多一个同名的工程，带着它的轨道，导出成片后再跟 Claude 说「把成片接到 <工程名>」。

- CapCut 工程：`~/Movies/CapCut/User Data/Projects/com.lveditor.draft/<工程名>/`
- 剪映工程：`~/Movies/JianyingPro/User Data/Projects/com.lveditor.draft/<工程名>/`

**装成电脑 App（只有 Claude 版）**：跟 Claude 说「安装 TapCut」，它会告诉你在 Claude 桌面 App 里点哪里（审片台的 ⋯ 菜单 →「Install as app」，需要你的 Claude 有这个选项）。装好后第一次打开，点「连接本地 CapCut / 剪映」并允许一次，之后本地的所有工程都在「导入轨道」的下拉菜单里，选一个点「导入」就行。只读取，不会改动工程。

主轨、画中画、文字、字幕、音乐 / 音效、特效会各自变成轨道，自动字幕变成文字稿。在 Claude 版审片台里，Claude 直接写进去；网页版的数据存在你的浏览器里，Claude 转好会给你一个 JSON 文件，拖进页面就导入了。

- **只读取**，不会改动工程文件。
- **素材链接不断**：每个片段记着原来连着的素材路径（`clip.src.path`，本地、移动硬盘、Google Drive 都原样保留，复合片段会列出里面的所有素材），鼠标停在片段上能看到。
- 视频要另外添加：在 CapCut 里导出成片，再用「添加视频」加进来。
- 新版剪映会把工程文件加密，读不了；可以用 CapCut 打开，或者导出字幕（SRT）交给 Claude。
- 命令行版本（给 Claude 用，会额外检查哪些素材现在不在硬盘上）：`node tools/capcut2tracks.mjs "<工程文件夹>" > tracks.json`
## 导出：把审片台的改动写回 CapCut

在审片台里用「编辑轨道」拖动或裁剪过片段后，跟 Claude 说一声：

> 把审片台的改动写回 CapCut

（页面右上角 **导入 / 导出** 面板里也有这句，点「复制」就行。）Claude 会：

1. 先告诉你要改哪些片段，请你关掉 CapCut；
2. **完整备份整个工程文件夹**到 `~/Movies/CapCut/TapCut Backups/<工程名>/<时间>/`；
3. 只改这些片段的时间（裁剪视频 / 音频时连素材入点一起改，画面不会错位），素材路径、特效、文字都不动；
4. 出问题一句话就能还原：`node tools/tapcut2capcut.mjs --restore "<备份文件夹>" --draft "<工程文件夹>"`。

主轨磁吸跟着 CapCut 走：CapCut 里开着，TapCut 的主轨也磁吸（只能改长短，后面的片段自动跟上，不留空隙）；CapCut 里没开，就照常自由拖。新版剪映的工程是加密的，写不回去。

## 轨道 JSON 格式

参考 [`example-tracks.json`](example-tracks.json)：

```json
{
  "duration": 30,
  "fps": 30,
  "tracks": [
    {
      "id": "hz",
      "name": "花字",
      "kind": "text",
      "clips": [
        { "id": "h1", "t0": 2, "t1": 4.5, "label": "重点词 A" }
      ]
    }
  ],
  "transcriptFrom": "sub"
}
```

- `t0` / `t1`：片段在成片里的开始、结束时间（秒）。
- 在页面里打开「编辑轨道」可以拖动片段、改长短。改过的片段会多一个 `orig`（原来的 `t0` / `t1`），Claude 照着新时间去改工程。
- `kind` 决定颜色：`video` 钴蓝、`sub` 灰、`text` 酸性黄绿、`gfx` 紫、`pkg` 天蓝、`audio` 薄荷绿（配色来自 By StarryShen 品牌色板）。每条轨道颜色都会不一样：`kind` 重复或没写时，页面会按轨道名猜（画面、字幕、旁白、BGM、包装……），撞色了就自动换一个。想指定颜色可以给轨道加 `"color": "#ff9a4d"`。
- **实时预览（可选）**：给 JSON 加 `"preview": { "assetId": "…" }`（或 `"src": "https://…"`），指向一条**干净的底片**：时长、剪辑点和成片一样，但不烧字幕、花字、文字包装。片段带 `"text"`（或图片 `"img": "assetId"`）就会被审片台现场叠在画面上；位置和样式写在轨道或片段的 `"style"` 里：`x` / `y`（画面中心点，0–1，默认 0.5 / 0.8）、`size`（字高占画面高度，默认 0.045）、`color`、`stroke`、`strokeW`（描边占字高，默认 0.12）、`bg`、`weight`、`font`、`maxW`、图片用 `w`。播放器右下会出现「实时预览」按钮；打开后在「编辑轨道」里拖动、改长短，画面马上跟着变，不用等渲染。轨道列表越靠上，叠得越靠上层。
- 文字稿二选一：`"transcriptFrom": "某条轨道的 id"`（用那条轨道的片段当文字稿，片段可以带 `full` 全文和 `speaker` 说话人），或者直接给 `"transcript": [{ "t0": 0, "t1": 3, "text": "……", "sp": "嘉宾" }]`。

可以让 Claude 或 ChatGPT 读你的剪辑工程（Premiere XML、FCPXML、剪映草稿、字幕 SRT 等）帮你生成这个文件。

---

## English

**TapCut** is a single-file, Frame.io-style video review tool by **[Starry Shen](https://github.com/bystarryshen)**. Open https://bystarryshen.github.io/tapcut/, add a local video, optionally ask Claude to import its tracks from a CapCut / 剪映 project (read-only, every clip keeps its media path) or an edit-track JSON (see `example-tracks.json`), and leave comments on a frame, a range, or a specific clip on the timeline. Everything stays in your browser (IndexedDB); nothing is uploaded. It can also run as a Claude artifact with the `db`, `assets`, `user` and `ui` capabilities, so Claude can read and resolve the comments. The UI is in Chinese.

## License

[MIT](LICENSE) © 2026 Starry Shen
