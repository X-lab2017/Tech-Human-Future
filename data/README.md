# 节目资料与校审

[节目目录与字段](../catalog/README.md)　·　[校审记录](review/README.md)　·　[每周更新](../docs/weekly.md)

按北京时间的发布日期归年，期号作文件名。音频留在原平台。早期时长根据末条字幕估算，个别音频地址可能失效，可到相应的节目页复核。

| 目录 | 用途 |
| --- | --- |
| `originals/` | 原始字幕或初转稿，保留字节与换行 |
| `subtitles/` | 校订字幕，保存毫秒级时间 |
| `transcripts/` | 分段校审稿，与校订字幕逐段对应 |
| `review/` | 变更记录、资料缺口与复核依据 |
| `books/` | 早期独立荐书资料，不计入节目期数 |

在仓库根目录运行 `python3 -B tools/pie.py info 244` 可查看一期的节目页、收听链接和文件位置。查阅其他期时更换期号即可。

## 2022 至 2025 年

这四年的 208 期来自 [joqk12345 / Podcast-Subtitle 固定版本](https://github.com/joqk12345/Podcast-Subtitle/tree/c494fc162d12383adb4ee5c7e0a0b59468497acf)。每条记录保留来源 URL、Git 对象标识、原件及整理版的校验摘要。逐期核对了声湃的[节目单](https://wav.pub/p/pie?page=3)、[上游节目总表](https://github.com/joqk12345/Podcast-Subtitle/blob/c494fc162d12383adb4ee5c7e0a0b59468497acf/pie-srt/PIE节目总表.csv)和[字幕导航](https://github.com/joqk12345/Podcast-Subtitle/blob/c494fc162d12383adb4ee5c7e0a0b59468497acf/pie-podcast-nav-v2.md)。

- 第 104 期的旧标题少了“期”字。第 121 期源文件有两层 .srt 后缀。第 155、156 期位于 pie-srt 根目录。归档使用实际存在的文件。
- 第 188 期未列入新版导航，但[字幕文件](https://github.com/joqk12345/Podcast-Subtitle/blob/c494fc162d12383adb4ee5c7e0a0b59468497acf/pie-srt/v2/pie-ep188.mp3.srt)仍在，音频地址从[旧索引](https://github.com/joqk12345/Podcast-Subtitle/blob/f665f700310189a110c1238d4df35d7e53b9703a/pie-podcast-nav-v2.md)核回。
- 早期各期按主标题提供整期入口，带 `kind: episode` 标记。时长依据字幕末条估算。9 个[荐书文件](books/README.md)保留在单独目录，未虚拟出 9 个新节目。

## 2026 年归档

依据[《后互联网时代的乱弹》节目单](https://wav.pub/p/pie)和 [RSS](https://proxy.wavpub.com/pie.xml) 中的发布日期，按北京时间归年。2026 年 1 月 4 日至 12 月 26 日共 51 期，第 196 至 245 期外，3 月 15 日还有四周年特别篇（SP4）。第 195 期《你好2026》发布于 2025 年 12 月 28 日。

| 来源 | 范围 | 核对方法 |
| --- | --- | --- |
| [joqk12345 / Podcast-Subtitle](https://github.com/joqk12345/Podcast-Subtitle/tree/c494fc162d12383adb4ee5c7e0a0b59468497acf/pie-srt/v2) | 第 196 至 236 期，另含 SP4，共 42 期 | 每期记录上游固定版本的链接和原始字幕摘要 |
| [节目原音](https://proxy.wavpub.com/pie.xml) | 第 237 至 245 期，共 9 期 | 从节目原音用 [SenseVoice Small](https://github.com/FunAudioLLM/SenseVoice) 和 [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) 补转，记录原音及初转字幕摘要 |

2026 年入库时保留了此前整理的分集 TXT 和 SRT 原文件，只将文件名统一为期号。两种格式保留同一份正文。原整理过程做过断句、标点、零宽字符清理及部分专名校正。51 期共 91 小时 30 分 18 秒、115,087 条字幕、12,416 个阅读段落，含 1,392,720 个汉字。按 U+3400 至 U+9FFF 统计汉字。

## 2027 年归档

[第 246 期《启发式学习》](https://wav.pub/e/WPTK_ytty2XSTVw6Q7R7E)按北京时间 1 月 2 日归档。时长以声湃 RSS 为准，原音经 SenseVoice Small 与 sherpa-onnx 转写，按静音间隔切分，字幕时间为近似值。原音摘要记在年度目录，初转原件保留。节目组简介、声湃分章和往期书目用于交叉核对。[校订记录](review/2027-246.json)列出改动，未逐句听校。

## 引用时留意

- 文字含机器转写，未逐字听校。专名、数字、否定词和多人插话尤其要听原音。没有可靠依据时，不把一句话归给特定主播。
- 时间均为单期内的相对位置。494 个话题起点参考声湃分章并有微调。话题名、归类和导读供查找使用，不能当作原话。最稳妥的引用是节目名、期号、发布日期、起止时间和原节目链接。
- 音频留在节目原平台。本仓库保留来源，节目内容与上游字幕权益归相应权利人。
