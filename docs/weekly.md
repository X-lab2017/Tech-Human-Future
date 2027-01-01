# 每周更新与发布

[共建入口](../CONTRIBUTING.md) · [展馆维护](museum.md) · [听友来信](community.md)

由节目组按周发起，在仓库根目录执行下列命令。先对照[声湃 RSS](https://proxy.wavpub.com/pie.xml)、[节目主页](https://wav.pub/p/pie)与 `catalog/` 最近一期。按北京时间确认年份，按期号和节目页去重。没有新节目时，可只处理勘误和来信。

## 1. 录入一集

从上游取得 SRT，或用已获授权的节目原音转写。核对期号、时长、开头和结尾，保留原件。节目简介不能替代原话。把本期文件暂放在本地 `inbox/`，元数据可参考 [2026 年目录](../catalog/2026.json) 中的一条记录。

| JSON 字段 | 填写方式 |
| --- | --- |
| `id` | 字符串。正片用数字，番外用 X 加两位数字，周年特别篇用 SP 加周年数。三者分别编号。 |
| `title`、`date` | 标题不含期号，日期用 YYYY-MM-DD。可另填含期号的完整标题 `label`。 |
| `homepage`、`audio` | 发布方提供的本期节目页和音频 HTTPS 地址。音频由原平台提供。 |
| `duration` | RSS 标注的秒数。缺失时可省略，脚本按字幕末尾估算并标记。 |
| `source_url` | 字幕来源的固定 HTTPS 链接。自行转写时可省略。 |
| `chapters` | 已核实的章节数组。每项含起点秒数 `start`、短标题 `label` 和类别 `group`，严格按时间递增。 |
| `group` | 没有分章时在顶层指定，整期作为入口。可选 `ai`、`software`、`education`、`business`、`engineering`、`society`、`world`、`culture`。 |

```sh
python3 -B tools/pie.py add inbox/episode.json inbox/episode.srt
```

逐期导入。脚本检查期号、节目页、音频和字幕摘要是否重复，跨年建立新目录并提示缺期。核对 `catalog/年份.json`、`data/originals/`、`data/subtitles/` 和 `data/transcripts/` 下的新增记录。发生自动整理时，检查 `data/review/` 中的变更记录。不要提交临时输入、音频或原始 RSS。

## 2. 核对节目手册

先预览订阅源的匹配结果。确认变更期号后，执行第二条命令。也可以在选项前传入本地保存的 `inbox/pie.xml`。

```sh
python3 -B tools/import_shownotes.py --dry-run
python3 -B tools/import_shownotes.py --write
```

打开[第 245 期目录](https://www.x-lab.info/Tech-Human-Future/listen.html?ep=245&t=0&guide=chapters)、[第 244 期节目资料](https://www.x-lab.info/Tech-Human-Future/listen.html?ep=244&t=0&guide=info)或[第 242 期听友回声](https://www.x-lab.info/Tech-Human-Future/listen.html?ep=242&t=0&guide=talk)对照。以下文件均在 `site/assets/`。

- **节目简介**由脚本增量写入 `shownotes.js`。复核书名、联系方式和过期活动。
- **章节与问题**写在 `programmes.js` 和 `onair.js`。前者记录提纲、来源和章节，后者的 `PIE.questions` 可补本期三问。优先使用节目组提纲，自行整理的标题注明来源。按原音核对转场、专名和相对秒数。缺少细目录时沿用 RSS 时间轴或档案话题索引，只有整期也可以上线。
- **收听平台**逐期对照[B 站合集](https://space.bilibili.com/760331/lists/276050?type=season)与[小宇宙节目页](https://www.xiaoyuzhoufm.com/podcast/6252b281d32de5100e54352d)，核实发布者、标题、期号和时长。`platforms.js` 记录 BV 号、Apple 播客单集和 B 站讨论，`conversations.js` 记录小宇宙单集与互动。没有核实的链接留空，沿用节目总页。
- **听友回声**按平台标明来源、读取日期及当时可见的播放、评论或弹幕数。缺失的数字不要写成零，不确定的时间填 `null`。用自己的话简述公开意见，略去个人信息。回看上期新增讨论和补发的单集。

同步检查[公开来信和新回复](community.md)，按需[更新展馆](museum.md)。平台留言不会自动成为仓库投稿。

## 3. 校审与重建

用 `info` 查看单期 JSON，包含收听链接、时间、话题和文件位置。省略期号时查看最新一期。用 `search` 在本地查找同一段中出现的多个词。默认返回期号、标题、日期、时间和回听链接。加 `--json` 可以取得相同的定位信息，只有显式加 `--context` 才在本地显示命中段落。

```sh
python3 -B tools/pie.py info
python3 -B tools/pie.py info 20
python3 -B tools/pie.py search 开源 教育 --limit 5
python3 -B tools/pie.py search 开源 教育 --limit 1 --context
```

处理勘误时，保留 `data/originals/`。同步修订 `data/subtitles/` 和 `data/transcripts/`，更新年度目录的摘要、条数和统计。按[校审记录](../data/review/README.md)留下修改前后的文字、时间和依据。不确定的专名先标记回听位置，避免把反问、引用或推测写成主播结论。

```sh
python3 -B tools/pie.py build
python3 -B tools/build_listener.py
python3 -B tools/check.py
```

第一步按当前资料重建索引，并只更新根目录 README 标记内的最新一期信息。第二步从 `site/index.html` 生成单集和搜索共用的 `site/listen.html`。第三步校验生成结果并运行 Python、Node.js 测试。[统计服务](../analytics/README.md)另测。检查差异，确认原始资料和维护记录都留在 `site/` 外。

## 4. 预览与发布

本地打开 `site/index.html`。用手机和桌面宽度检查最新一期、节目手册、整期播放、暂停与续听。跳到一个话题，试试「分享此刻」和「聊这段」传递的期号与时间。播放器在本机最多记住五期进度。只打开时间链接不应覆盖原进度。

检查通过后，把本次变更提交并推送到 `main`。在与 `origin/main` 对应的工作副本中预览发布差异，核实后发布。需要有仓库发布权限。

```sh
python3 -B tools/publish_site.py --dry-run
python3 -B tools/publish_site.py
```

脚本核对 `site/` 中的页面、资源和 `.nojekyll`，有清单外文件会停止。通过后将站点内容发布到 `gh-pages` 根目录，原有网址不加 `site/`。添加新页面或资源类型时，检查发布清单与对应测试。遇到独立变更先核实差异，不强推，不把整个 `main` 推到发布分支。

发布后逐项复查。

1. [官网首页](https://www.x-lab.info/Tech-Human-Future/)显示本期日期与标题，能从头听，也能续听。
2. [带一个问题找节目](https://www.x-lab.info/Tech-Human-Future/listen.html?q=点名限制一家公司使用，还算开源吗？)，核对整期入口与选听时间。旧链接[第一期 00:51:11](https://www.x-lab.info/Tech-Human-Future/listen.html?ep=1&t=3071)仍应定位到这一刻。
3. 搜索和逛展时没有请求全文。发布树不含文稿、字幕、校审记录或月度全文，旧资料网址也不应返回文件。`main` 仍公开保存资料，历史提交保持可查。

最后列出新增期号、缺期或待核实处、校审范围、来信编号及处理进展，附上已核实的收听链接和发布结果。
