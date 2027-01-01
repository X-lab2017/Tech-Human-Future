# 听友共建

[共建入口](../CONTRIBUTING.md) · [来信与回音](https://www.x-lab.info/Tech-Human-Future/community.html#board) · [仓库公开讨论](https://github.com/X-lab2017/Tech-Human-Future/issues)

## 寄出第一封来信

听到想说两句的地方，点收听页的「聊这段」，就能把回听链接附在信里。也可以直接选下面一个入口。已有相同话题，欢迎在原帖接着聊。

| 想做什么 | 写些什么 | Issue 标题前缀 |
| --- | --- | --- |
| [提名金句](https://www.x-lab.info/Tech-Human-Future/community.html) | 回听并标记时间，记下连续的一句原话，写明核对情况和推荐理由。已有提名可以补充理由或点 👍。 | `[乱弹金句]` |
| [提出勘误](https://www.x-lab.info/Tech-Human-Future/community.html?mode=fix) | 注明期号和时间，写明哪里需要再听一遍。有改法或公开出处也可以附上。 | `[乱弹勘误]` |
| [写给十周年的自己](https://www.x-lab.info/Tech-Human-Future/five.html#letter) | 挑一个问题，写下今天的回答。提交当天就会公开，2032 年可以回到原帖续写，没有定时投递或自动提醒。 | `[十年之约]` |
| [给节目组和听友写信](https://www.x-lab.info/Tech-Human-Future/community.html?mode=write) | 聊某一期、提选题、给展馆出主意。写清一个问题或一项建议即可。 | `[听友来信]` |

**只接收公开投稿。** GitHub 账号、标题、正文和回复都会公开。请勿填写自己或他人的电话、住址、邮箱等私人信息，也不要转贴聊天记录。其他平台的留言、个人收藏和选听记录不会自动成为投稿。

官网先生成预览，确认适合公开后，再登录 GitHub 创建 Issue。**收到编号才算寄出。** 暂时打不开 GitHub，可以复制预览内容，稍后用[仓库模板](https://github.com/X-lab2017/Tech-Human-Future/issues/new/choose)提交，请保留标题前缀。

记下编号或原帖链接。官网先显示上次核对的进展，点「查看实时更新」可查询近期状态，完整讨论以原帖为准。

## 节目组每周怎样处理

1. **查看来信。** 先读[最近更新的讨论](https://github.com/X-lab2017/Tech-Human-Future/issues?q=is%3Aissue+sort%3Aupdated-desc)，也看已关闭帖的新回复。发现私人信息，提醒发帖人移除，勿把原文复制进回复、网页或 Git 历史。重复投稿互相注明编号，约定在哪一帖继续。
2. **核对原音。** 提名要听前后文，辨清玩笑、转述和限定词。点赞供选编参考，未经听校不标作已核实。勘误按[校审步骤](weekly.md)处理。给选题和展馆建议说明下一步，公开信留作今后对读。
3. **回到原帖。** 被采纳的摘句写入 `site/assets/lines.js`，保留原有编号。修改上线后，在原帖附节目时间、展品链接或提交记录。需复听、资料不足或暂不采纳，也说明缘由。处理完成或重复的帖子可在解释去向后关闭。关闭不代表采纳。
4. **公布进展。** 在 `site/assets/board.js` 的 `replies` 填入已落实的结果。每项包含真实 Issue 编号 `number`、编辑自写的一句说明 `text` 和站内相对链接 `href`，例如 `listen.html?ep=20&t=5726`。检查编号能回原帖，链接能到对应位置。避免搬运账号、头像或来信全文。

## 同步官网摘要

在仓库根目录运行以下命令，检查并随更新提交生成的 `site/assets/discussions.js`。

```sh
python3 -B tools/discussions.py
```

脚本取最近更新的 30 条仓库记录，过滤 PR 和无关讨论，只输出核对日期、分类、编号、状态、评论数与更新日期。无法直连 GitHub 时，可把同一公开 API 的原始 JSON 数组通过标准输入传给 `python3 -B tools/discussions.py --stdin`。读取失败就保留旧摘要与旧日期，不手填空列表，也不提交原始响应。随[周更](weekly.md)发布后，再从官网核对一次。
