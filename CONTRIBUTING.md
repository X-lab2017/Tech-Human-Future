# 每周更新与听友共建

[听众首页](https://www.x-lab.info/Tech-Human-Future/) · [听友共建](https://www.x-lab.info/Tech-Human-Future/community.html) · [公开讨论](https://github.com/X-lab2017/Tech-Human-Future/issues) · [校审记录](review/README.md)

## 让好奇心把人带回节目

首页先让人听到最新一期。展馆可以从一本书、一座城或一个问题出发，留给听众自己去听三个人怎样相互追问。用一句短提示和可回听的时间标记，保留整期收听的选择。请勿将各个片段拼成整期速读，或把编辑转述当作主播原话。

- 整期从 `listen.html?ep=N&t=0` 开始。已核实的选听点用 `listen.html?ep=N&t=秒数`。听众点播放后，原节目从该处继续。分享时保留原期号和时间。
- 用 `listen.html?q=问题` 分享搜索，参数按网址规则编码。可试试[点名限制一家公司使用，还算开源吗？](https://www.x-lab.info/Tech-Human-Future/listen.html?q=点名限制一家公司使用，还算开源吗？)。官网用节目标题、问题、目录、展品和话题索引定位节目，关键词命中不能直接推断主播的观点。
- 公开的 `main` 保存资料与校审记录。原始字幕、整理稿和月度数据继续用于核对、索引和测试。官网不加载整段字幕或逐句文字，不放文稿、字幕和资料包的直达链接。修改流程时同时检查页面、搜索结果、旧分享链接和网络请求。

## 更新一期

由维护者按周发起。先看[节目订阅源](https://proxy.wavpub.com/pie.xml)、[节目主页](https://wav.pub/p/pie)与仓库最近一期。如果已有节目，先核查是否需要校订。没有新节目时可单独处理听友来信和已核实的修订。特别篇与番外独立编号，不占用正片的下一期。

1. 从上游字幕或已获授权的节目原音取得本期 SRT。核对开头、结尾、期号和时长。保留原件，不以节目简介还原发言。
2. 在本地 `inbox/` 放入单集 SRT 和元数据 JSON。按北京时间填写发布日期，网址使用节目发布方提供的实际链接。按原音核过的分章用相对秒数。没有分章时只填 `group`，暂以整期为入口。
3. 在仓库根目录运行下列命令。只依赖 Python 3.10 及以上的标准库。

```bash
python3 tools/pie.py add inbox/episode.json inbox/episode.srt
python3 tools/build_listener.py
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

## 节目手册与听友回声

[最新一期目录](https://www.x-lab.info/Tech-Human-Future/index.html#edition)与历年节目共用一份手册。打开 [第 245 期目录](https://www.x-lab.info/Tech-Human-Future/listen.html?ep=245&t=0&guide=chapters)、[第 244 期节目资料](https://www.x-lab.info/Tech-Human-Future/listen.html?ep=244&t=0&guide=info)或[第 242 期听友回声](https://www.x-lab.info/Tech-Human-Future/listen.html?ep=242&t=0&guide=talk)可查看样例。

1. **更新节目简介。** 完成本期字幕入库后运行 `python3 tools/import_shownotes.py --dry-run`，对照期号和来源。再用 `python3 tools/import_shownotes.py --write` 增量生成 `assets/shownotes.js`。也可将已保存的官方 RSS 路径 `inbox/pie.xml` 加在参数前。复核变更，尤其是书单、联系方式和过期活动。不要将原始 XML 纳入仓库。此次核查的 259 期 RSS 均未附时间轴。
2. **把提纲对到节目。** 在 `assets/programmes.js` 参照 245 期填写导读、来源和章节，按音频秒数排列。优先使用节目组提纲，另据字幕整理的标题要标明。对照原音检查开头、转场和可疑专名。引用、反问和被讨论者的意见不能直接归为主播观点。没有细目录时页面依次采用 RSS 时间轴、档案话题索引或整期简介。可在 `assets/onair.js` 的 `PIE.questions` 中补上本期三问，标出可信的时间。章节和问题在节目手册中按需展开。
3. **按期对齐发布平台。** 对照[B 站合集](https://space.bilibili.com/760331/lists/276050?type=season)和[小宇宙节目页](https://www.xiaoyuzhoufm.com/podcast/6252b281d32de5100e54352d)，核实发布者、期号、标题和时长。在 `assets/platforms.js` 补 B 站 BV 号、Apple 播客单集链接和可选的 B 站讨论。在 `assets/conversations.js` 补小宇宙单集和已核实的互动。缺项请留空，不从发布日期猜测链接或用零填补。
4. **摘录讨论。** 保留来源、读取日期和页面当时显示的播放数、评论数或弹幕数。不同平台的数据分开显示。只用自己的话归纳值得接着聊的公开意见，不收录账号、头像、联系方式或群聊。核实相关回听点，时间不确定就填 `null`。不要自动把平台留言转到 GitHub。请听友通过官网主动选择公开投稿。
5. **检查后发布。** 运行 `node tests/guide.cjs`、`node tests/player.cjs` 和上面的单元测试。用手机与桌面宽度查看目录和导读，试播章节、复制回听链接、核对「聊这段」的期号与时间、查看上期讨论。下次周更时核查新增回复和后来补发的平台单集。

## 维护节目索引

- 根目录 README、归档目录和网页索引从 `catalog/` 生成。新问题可补入 [guides.json](catalog/guides.json)。听单每项按“期号字符串、相对秒数、简短提示”排列，时间点要落在本期内。
- 维护者可以在本地用 `search` 查同一段中包含多个词的记录，再回听上下文。月度文件 `assets/text/` 仅在维护侧使用。官网从节目目录和年度话题索引选出相关节目。
- 更新共享播放器时修改 `index.html`，用 `tools/build_listener.py` 生成单集和搜索共用的 `listen.html`。本地预览可打开 `index.html`。播放音频需要联网。

```bash
python3 tools/pie.py search 开源 教育 --limit 5
python3 tools/pie.py build
python3 tools/build_listener.py
python3 tools/pie.py check
```

## 维护乱弹星图

打开 [乱弹星图](https://www.x-lab.info/Tech-Human-Future/stars.html)，可以[浏览星图全景](https://www.x-lab.info/Tech-Human-Future/stars.html#view=all)、[从第一期出发](https://www.x-lab.info/Tech-Human-Future/stars.html#ep=1)，也可以[回到第 44 期谈知识网络的片段](https://www.x-lab.info/Tech-Human-Future/stars.html#trail=1&step=5)。链接记录词条、年份或当前步骤，可直接分享。

- 新一期执行 `add` 后自动进入单期星图。已有词表会匹配分段文稿。未写编辑提问时，页面暂用首个章节。修改以下资料后，按上文重新生成索引、收听页并运行校验和单元测试，随提交更新 `assets/stars/` 中的生成文件。
- [词表](catalog/star-terms.json) 每行依次为规范名、类别、匹配表达式。按 NFKC 归一化并转为小写。可用竖线列别名，分支以中英文或数字开头，可加英文词边界。每词每段取首次匹配，位置重叠的不连线。共现用于寻找回听线索，不能由此推定立场、身份或因果。星图仅标注部分邻近词，完整列表从“关联词”进入。
- [单期提问](catalog/star-questions.json) 依次为期号字符串、相对秒数、编辑提问。[跨期追问](catalog/star-trails.json) 中每个片段按期号、秒数、短标题、编辑转述填写，依播出顺序排列。沿用已有路线和步骤编号，便于听众再次打开收藏。可用 `fruit` 附上一个留给听众的问题、思考提示和期号、秒数。请回到节目核对，并区分主播明确回顾与编辑对读。
- 检查首页入口、年份、单期星图、片段与寻路。可用“任天堂”和“知识网络”试一次寻路，每一步都应能回到对应的节目和时间。修改词表或校订字幕后，路径可能随资料变化。

## 维护乱弹声纹

[乱弹声纹](https://www.x-lab.info/Tech-Human-Future/soundprint.html)使用节目单、从分段文稿预先统计的数字和星图的年度索引。每周沿用上文的导入、生成和校验流程即可。随索引提交 `assets/sound-facts.js`，它逐期保存汉字数、字幕条数、估时标记和标题命中的词条编号。没有需要手填的汇总数。时间采用北京时间的发布日期。正片、番外和特别篇都进入数据图册，第一章默认只比较正片。

- 提及按期去重，复现以同一期两个段首的正时间差为准。话题潮汐默认三分钟，标题之外可改成一分钟或五分钟。跨年的比较保留了 2022 至 2026 年这一组历史观察。
- 共现使用星图的同段记录，剔除重叠词形。长卷和票根按段首归入时间格，每词每段计一次。每格以匹配最多的类别着色，并列时取词表中靠前的一类。这里的声纹表示节目数据，未提取声学特征。
- “分享本章”在网址中保留当前章节及选项。长卷的列、周历与标题格按期号定位，词语相遇的位置按期号和时间定位。更新时请保持旧期号不变。
- 票根链接形如 [第 44 期](https://www.x-lab.info/Tech-Human-Future/soundprint.html?ep=44#ticket)。从收听页点“票根”可带上当前播放秒数，例如[第 237 期 00:34:36](https://www.x-lab.info/Tech-Human-Future/soundprint.html?ep=237&at=2076#ticket)。这时生成的图片、扫码、回听与分享都保留该位置。普通票根的默认落点来自 `star-questions.json`，没有编辑提问的新一期从头播放。图像在浏览器内生成，网页不保存听众选择的纪念日。
- 更新后可核对唱片首尾两期、年度格子和票根回听。前端统计另有可选检查 `node tests/test_soundprint.cjs`，无需安装外部包。

## 思想博物馆的每周增补

六馆共用节目编号、时间和词表，听众可以从[柏林这颗星](https://www.x-lab.info/Tech-Human-Future/stars.html#term=柏林)走到一段原声，也可以在[一张网](https://www.x-lab.info/Tech-Human-Future/stars.html#tour=network)里按编辑选择的顺序回听。两种连线分别呈现同段提及和策展顺序。所有展品以收听页的期号和起始秒数为出处。

1. 按上文更新字幕、文稿和索引。首页、星图、声纹及实验室将读取新一期。已有词表能识别的新片段会进入书房和人生地图。没有新书或新摘句时可只更新档案，无需为凑数改动展品。
2. [乱弹书房](https://www.x-lab.info/Tech-Human-Future/library.html)的线索由星图“书籍线索”分组提供。在 `assets/book-notes.js` 补入核过上下文的书名、出处、导读，只有明确推荐时才标为荐读。修正展示名请保留原检索名与旧链接。
3. [乱弹人生地图](https://www.x-lab.info/Tech-Human-Future/map.html)按“城市与区域”分组匹配。新增地点在 `assets/places.js` 补近似坐标。城市被提及不等同于有人去过，标注亲历、阅读或记忆需核对叙述上下文。地图底图来源和说明见 `assets/coasts.js`。
4. [乱弹金句馆](https://www.x-lab.info/Tech-Human-Future/quotes.html)在 `assets/lines.js` 记录短摘句。核对起始字幕和连续文字，标点可整理，编辑解读另放。正式对外引用前请回听原音。
5. [乱弹实验室](https://www.x-lab.info/Tech-Human-Future/lab.html)的八个实验在浏览器中重算。新一期可能改变某一历史节点占当前总量的比例。CSV 反映打开时的数据与选项。
6. [五周年特展](https://www.x-lab.info/Tech-Human-Future/five.html)和星图的馆际导览共用 `assets/exhibits.js`。保持路线标识与旧站序稳定。每一站都提供从头听和按时间选听的入口，跨期串联、标题和提问属于编辑文字。手册印章和收藏保存在听众浏览器中。“写给十周年的自己”是公开信，听友在 GitHub 确认提交后即可公开讨论。

改动完成后，在仓库根目录重建并检查生成结果，再运行 Python 和 Node.js 测试。

```sh
python3 tools/pie.py build
python3 tools/build_listener.py
python3 tools/pie.py check
python3 -m unittest discover -s tests
for test_file in tests/*.cjs; do node "$test_file" || exit 1; done
```

上线后从星图进入一处展品，用参观手册返回，检查先前的词条、年份或路线步骤是否恢复。另抽查新一期在收听页、声纹票根和实验室中的定位。每周由节目组发起更新。

## 首页和听友共建

首页优先显示最新一期与播放键，手册按需展开。播放器在本机最多保存五期收听位置。打开带时间的链接要尊重指定的秒数，单纯查看链接不应覆盖原有进度。新一期不必等待人工选段即可上线。使用节目自有音频网址，音频仍由原平台提供。

[来访足迹](https://www.x-lab.info/Tech-Human-Future/stats.html)提供独立的本地模拟视图。当前公开版默认关闭采集。自托管、测试和上线检查见 [analytics/README.md](analytics/README.md)。不要向仓库上传访问日志、数据文件或密钥。

### 怎样参与公开讨论

这里只接收公开投稿。请选择一类，先搜一搜有没有相同的问题。已有讨论可以直接在原帖回复。也可以从[仓库模板](https://github.com/X-lab2017/Tech-Human-Future/issues/new/choose)开始，保留标题前缀，便于听友回访。

| 入口 | 标题前缀 | 一封来信写什么 |
|---|---|---|
| [提名金句](https://www.x-lab.info/Tech-Human-Future/community.html) | `[乱弹金句]` | 从收听页或金句馆进入。回听并标记时间，记下听到的一句原话，注明回听情况和推荐理由。 |
| [听友勘误](https://www.x-lab.info/Tech-Human-Future/community.html?mode=fix) | `[乱弹勘误]` | 标记期号和时间，写明需要复听的地方，按需补充改法和线索。 |
| [写给十周年的自己](https://www.x-lab.info/Tech-Human-Future/five.html#letter) | `[十年之约]` | 选一个问题，写下今天的回答。发布当天就能读到，2032 年可回到同一帖续写，没有定时投递。 |
| [听友来信](https://www.x-lab.info/Tech-Human-Future/community.html?mode=write) | `[听友来信]` | 聊节目、提选题、建展馆。写清一个问题或一项建议，可附相关节目和公开资料。 |

**账号、标题、正文和回复都会公开。** 不提供私信或非公开寄存。请勿填写自己或他人的电话、住址、邮箱等私人信息。不要转贴聊天记录。小宇宙评论、微信群消息、个人收藏和自选片单都不会自动成为仓库投稿。

在官网预览并确认内容适合公开，再前往 GitHub。暂时无法访问 GitHub 时，可以先复制公开稿，稍后自行登录仓库提交。**以 GitHub 创建 Issue 并给出编号为准。** 官网不会代发。请保留编号或帖子链接，到[公开进展](https://www.x-lab.info/Tech-Human-Future/community.html#board)回访。官网先显示上次核对的摘要，点击「查看实时更新」可查询近期状态，完整记录以原帖为准。

### 节目组每周如何处理

1. **看新帖和新回复。** 更新节目时检查[最近更新的讨论](https://github.com/X-lab2017/Tech-Human-Future/issues?q=is%3Aissue+sort%3Aupdated-desc)，包括已关闭帖中的补充。遇到私人信息，先处理误发，提醒发帖人移除，勿将原文复制进回复、网站或 Git 历史。重复投稿在原帖之间互相给出编号，说明后续集中讨论的位置。
2. **在原帖说明进展。** 需要复听或缺少资料，写明还要核实什么。提名按期号、时间回听，核对上下文、转述、限定词和玩笑背景。👍 供选编参考，未核实的内容不标“已听校”。勘误按下节处理。选题和展馆建议说明可行的下一步或暂缓原因。公开信保留供后续对读，无须当作待修复的问题。
3. **落实后给出可查的结果。** 金句入选时更新 `assets/lines.js`，保留旧编号。修订或新增内容通过检查并上线后，在原帖回复改了什么，附可打开的节目时间、展品链接或提交记录。暂不采纳也说清理由。处理完成或重复的帖子可在说明去向后关闭。关闭本身不代表采纳。
4. **让官网也能看到进展。** 选取已落实的结果，在 `assets/board.js` 的 `replies` 数组中填入真实 Issue 编号 `number`、编辑自写的一句说明 `text` 和本站相对链接 `href`。只写结果和出处，不搬运账号、头像或来信全文。发布前检查编号能回到原帖、链接能到达对应修改，发布后再从官网复核。

随节目更新运行 `python3 tools/discussions.py`，同步提交生成的 `assets/discussions.js`。只读取最近更新的 30 条仓库记录，在脚本里排除 PR 和无关讨论，输出核对日期、分类、编号、状态、评论数和更新日期。不能直连 GitHub 时，可通过已连接的 GitHub 服务读取同一个公开 API，将原始 JSON 数组通过标准输入交给 `python3 tools/discussions.py --stdin`。读取失败时保留旧摘要和旧日期，不手填空列表或提交原始响应。

## 收到纠错

对照期号、时间和原音确定改动。保留 `originals/`，在 `subtitles/` 与 `transcripts/` 同步修订，更新对应年度目录的摘要与统计，另记修改前后文字、时间和核对依据。按上文重新生成索引与收听页，检查结果并在本地检索修正后的用词。仍有争议的专名先保留原文与时间，不替说话人补全意见。

## 更新在线门户

[听众官网](https://www.x-lab.info/Tech-Human-Future/) 通过 GitHub Pages 从 `gh-pages` 发布。两个分支的文件范围不同。

- `main` 仍为公开的完整资料仓库，保留原始文件、整理记录、工具、测试和生成结果。
- `gh-pages` 的发布内容仅包括 `.nojekyll`、根目录 HTML 和展示需要的 `assets/` 文件。排除 `assets/text/`、其他非展示数据和资料目录。分支分开发布不会让已公开的资料或历史提交变成私有。

按上文生成收听页并通过检查后，核对差异，将本次更新提交并推送到 `main`。在对应的主分支工作副本中运行发布脚本。若想先检查待发布的文件，可用 `python3 tools/publish_site.py --dry-run`。

```bash
python3 tools/publish_site.py
```

脚本从已推送的 `origin/main` 选取展示文件，再以快进方式更新 `gh-pages`。不要把 `main` 的提交直接推送到 `gh-pages`。遇到分支变动或发布失败，先检查差异，避免强推。

发布后检查以下三点。

1. 首页的最新期号、日期和标题正确，整期播放、暂停、续听与从头听均可用。
2. 用一个问题找到相关节目，从标记位置播放并分享。打开[第一期 00:51:11](https://www.x-lab.info/Tech-Human-Future/listen.html?ep=1&t=3071)，确认原链接仍定位到这一刻，且可以回到开头。
3. 搜索和访问各馆时浏览器没有请求 `assets/text/`。核对发布分支中没有月度全文、文稿与字幕目录，线上直接访问旧资料路径也不能返回原文件。
