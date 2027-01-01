# 每周更新与听众纠错

[听众首页](README.md) · [校审记录](review/README.md)

## 更新一期

由维护者按周发起。先看[节目订阅源](https://proxy.wavpub.com/pie.xml)、[节目主页](https://wav.pub/p/pie)与仓库最近一期。如果已有节目，先核查是否需要校订。没有新节目就不用提交。特别篇与番外独立编号，不占用正片的下一期。

1. 从上游字幕或已获授权的节目原音取得本期 SRT。核对开头、结尾、期号和时长。保留原件，不以节目简介还原发言。
2. 在本地 `inbox/` 放入单集 SRT 和元数据 JSON。按北京时间填写发布日期，网址使用节目发布方提供的实际链接。按原音核过的分章用相对秒数。没有分章时只填 `group`，暂以整期为入口。
3. 在仓库根目录运行下列命令。只依赖 Python 3.10 及以上的标准库。

```bash
python3 tools/pie.py add inbox/episode.json inbox/episode.srt
python3 tools/pie.py check
python3 -m unittest discover -s tests
```

JSON 需要的字段如下。可从 [2026 年目录](catalog/2026.json)中选一条记录参照格式。

字段 | 含义
---|---
`id` | 字符串，正片用数字，番外用 X 加两位数字，周年特别篇用 SP 加周年数
`title`、`date` | 标题不含期号，发布日期为 YYYY-MM-DD
`label` | 含期号的完整标题，可省略
`homepage`、`audio` | 原节目页、音频 HTTPS 地址
`duration` | RSS 里的秒数，缺失时省略，按字幕末尾估算
`source_url` | 字幕来源固定链接，自行转写可省略
`chapters` | 可选数组。每项包含 `start`、`label`、`group`，时间由小到大
`group` | 没有分章时指定主题。类别为 ai、software、education、business、engineering、society、world、culture

工具检查期号、原音、节目页与字幕摘要是否重复。跨年自动建立年度目录，遇到缺期会列出缺口。完成后检查本期文稿、起止位置、回听、首页和时间链接，再提交新增原件、文稿、字幕、目录、生成页和校审记录。音频仍由原平台维护。没有新增内容时，生成器不会改写同内容文件。

## 让听众找得到

- 首页和听单从 `catalog` 生成。专题可以补入已有听单，或在 [guides.json](catalog/guides.json) 中添加新问题。每段按“期号字符串、相对秒数、导读”排列，时间点要落在本期内。
- 检索命令支持同一段落包含多个词。网页检索可以跨相邻字幕。两者都用于定位，不能把关键词命中次数当成观点数量。
- 本地打开 `index.html` 即可预览。门户只加载所读月份的数据，跨年搜索时再加载余下的文字。听众选择本地音频时，文件留在浏览器里。

```bash
python3 tools/pie.py search 开源 教育 --limit 5
python3 tools/pie.py build
python3 tools/pie.py check
```

## 维护乱弹星图

打开 [乱弹星图](https://www.x-lab.info/Tech-Human-Future/stars.html)，可以[浏览星图全景](https://www.x-lab.info/Tech-Human-Future/stars.html#view=all)、[从第一期出发](https://www.x-lab.info/Tech-Human-Future/stars.html#ep=1)，也可以[回到第 44 期谈知识网络的片段](https://www.x-lab.info/Tech-Human-Future/stars.html#trail=1&step=5)。链接记录词条、年份或当前步骤，可直接分享。

- 新一期执行 `add` 后自动进入单期星图。已有词表会匹配分段文稿。未写编辑提问时，页面暂用首个章节。修改以下资料后，运行 `build`、`check` 和上文的单元测试，随提交更新 `assets/stars/` 中的生成文件。
- [词表](catalog/star-terms.json) 每行依次为规范名、类别、匹配表达式。按 NFKC 归一化并转为小写。可用竖线列别名，分支以中英文或数字开头，可加英文词边界。每词每段取首次匹配，位置重叠的不连线。共现用于发现原文，不能由此推定立场、身份或因果。星图仅标注部分邻近词，完整列表从“关联词”进入。
- [单期提问](catalog/star-questions.json) 依次为期号字符串、相对秒数、编辑提问。[跨期追问](catalog/star-trails.json) 中每个片段按期号、秒数、短标题、编辑转述填写，依播出顺序排列。沿用已有路线和步骤编号，便于听众再次打开收藏。可用 `fruit` 附上一个留给听众的问题、思考提示和期号、秒数。请回到节目核对，并区分主播明确回顾与编辑对读。
- 检查首页入口、年份、单期星图、片段与寻路。可用“任天堂”和“知识网络”试一次寻路，每一步都应能读到对应的段落。修改词表或校订字幕后，路径可能随资料变化。

## 维护乱弹声纹

[乱弹声纹](https://www.x-lab.info/Tech-Human-Future/soundprint.html)使用节目单、分段正文和星图的年度索引。每周沿用上文的 `add`、`check` 流程即可。随索引提交 `assets/sound-facts.js`，它逐期保存汉字数、字幕条数、估时标记和标题命中的词条编号。没有需要手填的汇总数。时间采用北京时间的发布日期。正片、番外和特别篇都进入数据图册，第一章默认只比较正片。

- 提及按期去重，复现以同一期两个段首的正时间差为准。话题潮汐默认三分钟，标题之外可改成一分钟或五分钟。跨年的比较保留了 2022 至 2026 年这一组历史观察。
- 共现使用星图的同段记录，剔除重叠词形。长卷和票根按段首归入时间格，每词每段计一次。每格以匹配最多的类别着色，并列时取词表中靠前的一类。这里的声纹表示节目数据，未提取声学特征。
- “分享本章”在网址中保留当前章节及选项。长卷的列、周历与标题格按期号定位，词语相遇的原段按期号和时间定位。更新时请保持旧期号不变。
- 票根链接形如 [第 44 期](https://www.x-lab.info/Tech-Human-Future/soundprint.html?ep=44#ticket)。从读稿页点“票根”可带上当前播放秒数，例如[第 237 期 00:34:36](https://www.x-lab.info/Tech-Human-Future/soundprint.html?ep=237&at=2076#ticket)。这时生成的图片、扫码、回听与分享都保留该位置。普通票根的默认落点来自 `star-questions.json`，没有编辑提问的新一期从头播放。图像在浏览器内生成，网页不保存听众选择的纪念日。
- 更新后可核对唱片首尾两期、年度格子和票根回听。前端统计另有可选检查 `node tests/test_soundprint.cjs`，无需安装外部包。

## 思想博物馆的每周增补

六馆共用节目编号、时间和词表，听众可以从[柏林这颗星](https://www.x-lab.info/Tech-Human-Future/stars.html#term=柏林)走到一段原声，也可以在[一张网](https://www.x-lab.info/Tech-Human-Future/stars.html#tour=network)里按编辑选择的顺序回听。两种连线分别呈现同段提及和策展顺序。所有展品以读稿页的期号和起始秒数为出处。

1. 按上文更新字幕、文稿和索引。首页、星图、声纹及实验室将读取新一期。已有词表能识别的新片段会进入书房和人生地图。没有新书或新摘句时可只更新档案，无需为凑数改动展品。
2. [乱弹书房](https://www.x-lab.info/Tech-Human-Future/library.html)的线索由星图“书籍线索”分组提供。在 `assets/book-notes.js` 补入核过上下文的书名、出处、导读，只有明确推荐时才标为荐读。修正展示名请保留原检索名与旧链接。
3. [乱弹人生地图](https://www.x-lab.info/Tech-Human-Future/map.html)按“城市与区域”分组匹配。新增地点在 `assets/places.js` 补近似坐标。城市被提及不等同于有人去过，标注亲历、阅读或记忆需核对叙述上下文。地图底图来源和说明见 `assets/coasts.js`。
4. [乱弹金句馆](https://www.x-lab.info/Tech-Human-Future/quotes.html)在 `assets/lines.js` 记录短摘句。核对起始字幕和连续文字，标点可整理，编辑解读另放。正式对外引用前请回听原音。
5. [乱弹实验室](https://www.x-lab.info/Tech-Human-Future/lab.html)的八个实验在浏览器中重算。新一期可能改变某一历史节点占当前总量的比例。CSV 反映打开时的数据与选项。
6. [五周年特展](https://www.x-lab.info/Tech-Human-Future/five.html)和星图的馆际导览共用 `assets/exhibits.js`。保持路线标识与旧站序稳定。展品页按时间读取整段字幕，跨期串联、标题和提问属于编辑文字。手册印章和收藏由听众浏览器保存，给未来的信仅在页面暂存，由听众下载保管。

改动后在仓库根目录核对内容、链接和路由。配合原有 build、check 步骤运行下列测试。

```sh
python3 -m unittest discover -s tests
for test_file in tests/*.cjs; do node "$test_file" || exit 1; done
```

上线后从星图进入一处展品，用参观手册返回，检查先前的词条、年份或路线步骤是否恢复。另抽查新一期在读稿、声纹票根和实验室中的定位。每周由节目组发起更新。

## 首页和听友共建

首页先读最新节目。播放、跳转话题和变速在当前页完成，收听位置在本机最多保留五期。新一期不必等待人工选段即可上线。默认显示前、中、后话题，编辑可在 `assets/onair.js` 的 `themes` 为该期补充精选问题和起点。使用节目自有音频 URL，不把节目文件放进 Git。

- 从读稿页的“提名金句”进入[听友提名](https://www.x-lab.info/Tech-Human-Future/community.html)，选取连续字幕、回听后填写理由。也可在金句馆直接推荐或提出校订。收藏和自选三句为本机操作。转发片单只分享选出的条目，不携带访客身份。
- 通过小宇宙评论区或听友群看到的推荐，需要人工整理。不会自动读取平台评论或群聊。站外内容先征得对方同意再转述，不摘录听众个人信息。GitHub 公开提名用标题前缀 `[乱弹金句]`，纠错用 `[乱弹勘误]`。支持数用于发现值得回听的候选。
- 每周更新时，按期号和时间合并重复提名，回到原音检查文字、上下文和是否是转述。保留限定词和玩笑的背景，未核实的不标“已听校”。通过后将摘句追加到 `assets/lines.js`，旧条目不重新编号，记录对应公开提名链接。欢迎补充未获高赞、能带来不同视角的片段。
- [来访足迹](https://www.x-lab.info/Tech-Human-Future/stats.html)提供独立的本地模拟视图。当前公开版默认关闭采集。自托管、测试和上线检查见 [analytics/README.md](analytics/README.md)。不要向仓库上传访问日志、数据文件或密钥。

## 收到纠错

对照期号、时间和原音确定改动。保留 `originals/`，在 `subtitles/` 与 `transcripts/` 同步修订，更新对应年度目录的摘要与统计，另记修改前后文字、时间和核对依据。再运行 build 和 check，检索修正后的用词。仍有争议的专名先保留原文与时间，不替说话人补全意见。

## 更新在线门户

门户直接使用根目录的 `index.html`、`listen.html`、`stars.html`、`soundprint.html`、`library.html`、`quotes.html`、`map.html`、`lab.html`、`five.html`、`community.html`、`stats.html`、`assets/` 和 `.nojekyll`。只有静态文件，不依赖后端和私钥。[听众知识库](https://www.x-lab.info/Tech-Human-Future/) 由 GitHub Pages 提供。每周更新时先提交到 main，核对提交包含的文件，再将 gh-pages 快进到同一个提交。两个分支有分歧时先核对差异，不强推。

在已经提交并推送到 main 的工作副本中，可以用以下命令同步。命令先检查本地提交确实是主分支最新版本，再检查发布分支能否快进。

```bash
git fetch origin main gh-pages &&
test "$(git rev-parse HEAD)" = "$(git rev-parse origin/main)" &&
git merge-base --is-ancestor origin/gh-pages origin/main &&
git push origin HEAD:refs/heads/gh-pages
```

发布后访问首页，确认最新一期的日期和标题。找一句本期特有的短语，核对搜索命中、文稿位置和原音。再打开[第一期 00:51:11](https://www.x-lab.info/Tech-Human-Future/listen.html?ep=1&t=3071)，确认旧链接依然有效。
