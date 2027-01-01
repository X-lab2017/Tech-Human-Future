# 一起建这座思想博物馆

听到一句好玩的话，或觉得有个地方值得再听一遍？在单集播放器点「分享此刻」，就能留住那一期、那一刻。

## 给听友

- [提名金句](https://www.x-lab.info/Tech-Human-Future/community.html)或[提出勘误](https://www.x-lab.info/Tech-Human-Future/community.html?mode=fix)。记不清原话也可以报勘误，注明时间和疑问就好。
- [给我们写信](https://www.x-lab.info/Tech-Human-Future/community.html?mode=write)，聊选题、谈感受，或[写给十周年的自己](https://www.x-lab.info/Tech-Human-Future/five.html#letter)。

官网可以先预览，在 GitHub 确认创建 Issue 才算寄出。**账号、正文和回复都会公开，请勿填写私人信息。** 记下编号，到[来信与回音](https://www.x-lab.info/Tech-Human-Future/community.html#board)看进展。

## 第一次改网站

在本地打开 `site/index.html` 即可预览，听节目需要联网。首页与单集共用播放器。改动首页后，在仓库根目录生成收听页，再检查改动。需要 Python 3.10 或更高版本和 Node.js。

```sh
python3 -B tools/build_listener.py
python3 -B tools/check.py
```

从 `main` 新建分支，改好后向 `main` 发起 Pull Request。请写明改了什么、怎样核对，涉及节目时附上回听链接。我们希望听众从一个问题走进一整期谈话。官网保留从头听、续听和按时间选听，校审用的文字资料留在公开的 `main` 分支。

## 按任务找说明

| 想做什么 | 从这里开始 |
| --- | --- |
| 更新一期、校审资料、发布官网 | [每周更新与发布](docs/weekly.md) |
| 补一本书、一个地点或一条回听路线 | [展馆维护](docs/museum.md) |
| 投稿、处理听友来信、跟进勘误 | [听友共建](docs/community.md) |
| 单独测试或部署可选的访问统计 | [统计接入](analytics/README.md) |
