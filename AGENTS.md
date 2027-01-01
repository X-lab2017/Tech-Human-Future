# 《后互联网时代的乱弹》工作指引

目标是让听众愿意听完整期。页面以原声为主，用简短的问题和真实时间点引路。保留从头听、续听和定点回听。官网不加载连续文稿，不提供字幕下载，不把节目浓缩成替代收听的摘要。金句引用须短，并且能回听核实。

## 先定位，再读取

在仓库根目录执行。Python 3.10+ 与 Node.js 即可，无需安装依赖。先查期号和元数据，按任务读取相应文件，通常无需扫描整套资料。

```sh
python3 -B tools/pie.py info
python3 -B tools/pie.py info 244
python3 -B tools/pie.py search 开源 许可证 --year 2026 --limit 3 --json
```

- `info` 默认返回最新一期，也接受正片期号、番外 `X01`、特别篇 `SP4`。JSON 中的 `listen` 是整期入口，`chapters[].listen` 是话题入口，`files` 指向校审资料。
- `search` 查找同段出现的词，时间单位为秒。向听众提供回听链接。只有在本地核对时才需要 `--context`。机器转写可能有误，不能据此断定说话人。区分原话、编辑提问和听友观点。
- 官网链接以 `https://www.x-lab.info/Tech-Human-Future/` 为基准。整期用 `listen.html?ep=N&t=0`，选听用实际秒数。保留旧回听链接和展品标识。

## 按任务取用

| 任务 | 先看 | 修改位置 |
| --- | --- | --- |
| 本周节目、校审、发布 | [每周更新与发布](docs/weekly.md) | 年度目录在 `catalog/`，分期资料在 `data/` |
| 词条、荐书、金句、展馆 | [展馆维护](docs/museum.md) | 编辑词表在 `catalog/`，展品和界面在 `site/` |
| 公开提名、来信、勘误 | [听友共建](docs/community.md) | `.github/ISSUE_TEMPLATE/` 及已核实的站内回链 |
| 访问统计 | [自托管说明](analytics/README.md) | `analytics/` 独立维护，不把原始访问记录放进仓库 |

更新由节目组按周发起，不设置自动定时任务。核对声湃、上游字幕与最新一期，按北京时间归年，正片、番外和特别篇分别编号。用 `tools/pie.py add` 增量导入，保留原件。核实各平台讨论和新来信，不代听友发帖，不收集私密信息。

## 修改和交付

1. 修改目录或校审资料后运行 `python3 -B tools/pie.py build`。它更新 README 的最新一期标记区，以及 `site/assets/` 下的目录、声纹与星图索引。编辑共享播放器时改 `site/index.html`，运行 `python3 -B tools/build_listener.py` 生成 `site/listen.html`。
2. 运行 `python3 -B tools/check.py`，检查差异。涉及页面时预览手机和桌面，试播最新一期并复测旧时间链接。涉及统计服务时另按其说明测试。
3. 发布时先更新 `main`，按发布说明用 `tools/publish_site.py` 检查并快进发布。官网只发布 `site/` 的内容。禁止整库覆盖 `gh-pages` 或强推。仅维护仓库时无需发布官网。
4. 交付说明变更、验证结果及仍需核实的事项。周更另列新增期号、缺口、来信进展和可直接收听的链接。
