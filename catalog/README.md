# 从哪儿来的，怎样核对

[回到节目首页](../README.md)　·　[2026 年节目单](../transcripts/2026/README.md)　·　[2026 年数据](2026.json)

### 2026 年归档

依据[《后互联网时代的乱弹》节目单](https://wav.pub/p/pie)和 [RSS](https://proxy.wavpub.com/pie.xml) 中的发布日期，按北京时间归年。2026 年 1 月 4 日至 12 月 26 日共 51 期，第 196 至 245 期外，3 月 15 日还有四周年特别篇（SP4）。第 195 期《你好2026》发布于 2025 年 12 月 28 日。

| 来源 | 范围 | 核对方法 |
| --- | --- | --- |
| [joqk12345 / Podcast-Subtitle](https://github.com/joqk12345/Podcast-Subtitle/tree/c494fc162d12383adb4ee5c7e0a0b59468497acf/pie-srt/v2) | 第 196 至 236 期，另含 SP4，共 42 期 | 每期记录上游固定版本的链接和原始字幕摘要 |
| [节目原音](https://proxy.wavpub.com/pie.xml) | 第 237 至 245 期，共 9 期 | 从节目原音用 [SenseVoice Small](https://github.com/FunAudioLLM/SenseVoice) 和 [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) 补转，记录原音及初转字幕摘要 |

本次入库保留了此前整理的分集 TXT 和 SRT 原文件，只将文件名统一为期号。两种格式保留同一份正文。原整理过程做过断句、标点、零宽字符清理及部分专名校正。51 期共 91 小时 30 分 18 秒、115,087 条字幕、12,416 个阅读段落，含 1,392,720 个汉字。按 U+3400 至 U+9FFF 统计汉字。

### 引用时留意

- 文字含机器转写，未逐字听校。专名、数字、否定词和多人插话尤其要听原音。没有可靠依据时，不把一句话归给特定主播。
- 时间均为单期内的相对位置。494 个话题起点参考声湃分章并有微调。话题名、归类和导读供查找使用，不能当作原话。最稳妥的引用是节目名、期号、发布日期、起止时间和原节目链接。
- 音频留在节目原平台。本仓库保留来源，节目内容与上游字幕权益归相应权利人。

### 数据字段

每年一个 JSON 文件，`episodes` 按时间排列。`id` 为字符串期号，`date` 为北京时间发布日期，`duration` 是秒数。`homepage` 和 `audio` 指向节目页和原音。`source_url` 指向上游字幕，没有上游链接时为空。

`chapters` 中的 `start` 是相对秒数，`label` 是整理的标签，`group` 是一个主要分类。一次讨论往往跨越多个领域，查漏时可搜全文。文本位置由 `transcripts/年份/期号.txt` 和 `subtitles/年份/期号.srt` 确定。时间轴采用 SRT 毫秒值，TXT 段首只显示整秒。

`txt_sha256`、`srt_sha256` 用于核对仓库文件。`original_sha256` 对应上游原始字幕或补转初稿，`audio_sha256` 只在留有完整原音校验信息时提供。
