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

## 收到纠错

对照期号、时间和原音确定改动。保留 `originals/`，在 `subtitles/` 与 `transcripts/` 同步修订，更新对应年度目录的摘要与统计，另记修改前后文字、时间和核对依据。再运行 build 和 check，检索修正后的用词。仍有争议的专名先保留原文与时间，不替说话人补全意见。

## 门户文件

门户直接使用根目录的 `index.html`、`listen.html`、`assets/` 和 `.nojekyll`。只有静态文件，不依赖后端和私钥。若仓库托管整站，发布分支需与主分支的相应文件保持一致。
