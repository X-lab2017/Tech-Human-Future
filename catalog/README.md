# 节目目录

[参与共建](../CONTRIBUTING.md)　·　[资料来源与校审](../data/README.md)　·　[每周更新](../docs/weekly.md)

年度文件按北京时间归年。期号使用字符串，正片如 `244`，番外如 `X01`，特别篇如 `SP4`。听众可从[往期节目](https://www.x-lab.info/Tech-Human-Future/index.html#archive)按年份找节目。

| 文件 | 记录内容 |
| --- | --- |
| `YYYY.json` | 该年全部节目、播放来源、时长、章节和校验摘要 |
| [guides.json](guides.json) | 跨期听单与回听时间 |
| [star-terms.json](star-terms.json) | 星图词条、分组和匹配规则 |
| [star-questions.json](star-questions.json) | 对应单期和时间的编辑提问 |
| [star-trails.json](star-trails.json) | 连接多期节目的线索 |

## 如何查询

在仓库根目录运行下列命令。第一条查最新一期，第二条查指定期号，第三条返回在同一段中同时提到两个关键词的时间点。所有时间都是相对节目开头的秒数，定位结果供回听核对。

```sh
python3 -B tools/pie.py info
python3 -B tools/pie.py info 244
python3 -B tools/pie.py search 开源 许可证 --limit 3 --json
```

## 年度文件字段

每年一个 JSON 文件，`episodes` 按时间排列。`id` 为字符串期号，`date` 为北京时间发布日期，`duration` 是秒数。`homepage` 和 `audio` 指向节目页和原音。`source_url` 指向上游字幕，没有上游链接时为空。

`chapters` 中的 `start` 是相对秒数，`label` 是整理的标签，`group` 是一个主要分类。一次讨论往往跨越多个领域，查漏时可搜全文。文本位置由 `data/transcripts/年份/期号.txt` 和 `data/subtitles/年份/期号.srt` 确定。时间轴采用 SRT 毫秒值，TXT 段首只显示整秒。

`txt_sha256`、`srt_sha256` 用于核对仓库文件。`original_sha256` 对应上游原始字幕或补转初稿，`audio_sha256` 只在留有完整原音校验信息时提供。
