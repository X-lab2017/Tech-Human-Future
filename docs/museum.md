# 给展馆添一条回听线索

[共建入口](../CONTRIBUTING.md) · [每周更新与发布](weekly.md) · [听友来信](community.md)

从哪儿进馆都能回到节目。比如[书房里的《柏林》](https://www.x-lab.info/Tech-Human-Future/library.html#book=柏林)，既能[从头听第 20 期](https://www.x-lab.info/Tech-Human-Future/listen.html?ep=20&t=0)，也能[从 01:35:26 听](https://www.x-lab.info/Tech-Human-Future/listen.html?ep=20&t=5726)。一张书卡只需给出一个值得追问的细节，留点好奇心给谈话本身。

## 选好位置

1. 用 `python3 -B tools/pie.py info 20` 核对标题、时长和收听链接，回听前后几分钟。整期链接用 `listen.html?ep=N&t=0`，选听用原节目的相对秒数。只知道是哪一期，就从头听。
2. 区分原话、编辑转述和提问。两期都提到同一个词，未必在讨论同一个问题。编辑把它们放在一起时，要让听众能听出各自在说什么。
3. 新一期入库后，已有词表会匹配新内容。星图、声纹、实验室随索引更新，书房和地图也会获得新线索。只有书目、地点或摘句核实后才补展品，保留旧编号和旧链接。

## 星图与主题听单

[乱弹星图](https://www.x-lab.info/Tech-Human-Future/stars.html#view=all)既能[从第一期出发](https://www.x-lab.info/Tech-Human-Future/stars.html#ep=1)，也能[沿一条路线听到第 44 期](https://www.x-lab.info/Tech-Human-Future/stars.html#trail=1&step=5)。以下四份资料放在 `catalog/`，生成的年度索引放在 `site/assets/stars/`。

| 资料 | 怎样补充 |
| --- | --- |
| [词表](../catalog/star-terms.json) | 每行填规范名、类别、匹配表达式。可用竖线列别名，每个分支以中英文或数字开头，可加英文词边界。先做 NFKC 归一化并转小写。 |
| [单期提问](../catalog/star-questions.json) | 填期号字符串、秒数和问题。无提问时可沿用节目章节。 |
| [跨期追问](../catalog/star-trails.json) | 按播出顺序填写期号、秒数、短标题和编辑转述。可用 `fruit` 补充提问、思考提示和对应期号、秒数。保留既有步骤编号。 |
| [主题听单](../catalog/guides.json) | 选一条值得反复追问的线索。每项按期号字符串、秒数、简短提示排列，起点须在该期时长内。 |

词表每词每段取首次匹配，位置重叠的词不连线。自动共现表示在同段提及，不能由此推断身份、因果或立场。星图只标部分邻近词，完整列表见「关联词」。[一张网](https://www.x-lab.info/Tech-Human-Future/stars.html#tour=network)这样的馆际导览则采用编辑选定的顺序。

## 各馆资料

以下文件都在 `site/assets/`。站内链接保留 `library.html#book=柏林` 这样的写法，网址前不加仓库目录名。

- [乱弹书房](https://www.x-lab.info/Tech-Human-Future/library.html)取星图的「书籍线索」。在 `book-notes.js` 写入核实的书名、期号、秒数和提示。只有明确推荐才标为荐读。修正书名时保留原检索名和旧书签。
- [乱弹人生地图](https://www.x-lab.info/Tech-Human-Future/map.html)取「城市与区域」。在 `places.js` 补近似坐标，底图来源见 `coasts.js`。提及一座城不代表去过那里，标为亲历、阅读或记忆前要核实上下文。
- [乱弹金句馆](https://www.x-lab.info/Tech-Human-Future/quotes.html)在 `lines.js` 保存短摘句。核对首条字幕的起点与连续文字，允许整理标点，解读另写。自动检查只能验证文字顺序，正式引用前仍要回听原音。
- [乱弹实验室](https://www.x-lab.info/Tech-Human-Future/lab.html)的八个实验在浏览器里计算。增加节目会影响历史节点占总量的比例，导出的 CSV 反映当时的数据与选项。
- [五周年特展](https://www.x-lab.info/Tech-Human-Future/five.html)与星图共用 `exhibits.js`。保持路线标识与站序稳定，每站给出核过的回听点。参观印章、收藏留在浏览器里，[写给十周年的自己](community.md)另由听友确认后公开。

## 乱弹声纹的统计口径

[乱弹声纹](https://www.x-lab.info/Tech-Human-Future/soundprint.html)展示节目数据，未提取声学特征。它使用节目单、星图年度索引及生成的 `site/assets/sound-facts.js`。文件逐期记录汉字数、字幕条数、估时标记和标题命中的词条编号，无需手填汇总数。

- 发布日期按北京时间。正片、番外和特别篇都进入数据图册，第一章默认只比较正片。跨年比较保留 2022 至 2026 年这组历史观察。
- 提及按期去重。复现以同一期两个段首的正时间差为准。话题潮汐默认三分钟，另有一分钟和五分钟选项。
- 长卷和票根按段首归入时间格，每词每段计一次，剔除重叠词形造成的共现。每格按匹配最多的类别着色，并列时取词表中靠前的一类。
- 「分享本章」在网址里保留章节和选项。长卷、周历与标题格按期号定位，词语相遇的位置再带上秒数。
- [普通票根](https://www.x-lab.info/Tech-Human-Future/soundprint.html?ep=44#ticket)的默认起点来自单期提问，未设提问就从头开始。从收听页生成的[第 237 期 00:34:36 票根](https://www.x-lab.info/Tech-Human-Future/soundprint.html?ep=237&at=2076#ticket)会把那个时刻带到分享和扫码回听里。图片在浏览器中生成，网站不保存所选纪念日。

## 改完试一遍

按[周更流程](weekly.md)重建、检查和发布。可先运行 `node tests/test_soundprint.cjs` 单测声纹。换一个年份，用「任天堂」和「知识网络」寻路。词表调整可能改变路径，每一步仍应带回对应节目。选一个展品，试试从头听、按时间听、分享和返回。检查词条、年份、路线步骤能否恢复，再抽查首尾两期的唱片、年度格子和票根。

## 收听海报

首页和单期播放器共用「做海报」。整期二维码从头听，时间点取打开面板时的播放秒数，博物馆二维码回首页。推荐语只绘制在本机图片上，关闭面板即清空，链接不携带推荐语。

新节目自动使用带章节刻度的唱片图案。若有专属插画，在 `site/index.html` 的 `posterArt` 模板中登记期号和 3:2 图片，在 `tools/publish_site.py` 中核准图片路径，再运行 `python3 -B tools/build_listener.py` 同步单期页。发布前保存海报，扫码核对期号、秒数和整期入口。
