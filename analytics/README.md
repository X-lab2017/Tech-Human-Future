# 思想博物馆 · 可选的第一方访问统计

优先考虑大陆同源自托管。另提供可选 Cloudflare 版本。两者共用请求处理、建表和聚合逻辑，任选一套，数据库相互独立。静态门户可以独立运行。把本目录提交到 GitHub Pages 不会运行服务、开通数据库或开启采集。示例默认关闭，未接入时前端应显示“尚无可用统计”。没有历史访问记录可供回填。

只统计同意参与后成功写入的页面浏览量（PV）。同一人再次打开或刷新可能多计，拒绝参与、拦截、限流和网络失败会漏计。此指标不能推算独立听众、收听人数、播放次数或收听地点。

## 两个接口

同源前缀为 `https://www.x-lab.info/Tech-Human-Future/_stats/`。不支持查询参数、任意日期切片、交叉查询或跨域调用。服务端使用北京时间，忽略客户端时钟。

- `POST view` 只接受官网 Origin 的 JSON，正文最多 256 字节。仅在前端已获得明确同意后调用一次。成功返回 204。前端使用 `credentials: 'omit'`、`referrerPolicy: 'origin'` 和 `redirect: 'error'`，不发送页面路径、原始来源地址、标识符或其他附加字段。不要对失败请求自动重试。尊重 GPC 和 DNT，用户撤回后停止上报。
- `GET summary` 只读取公开聚合值，不增加浏览量。返回 200 JSON 时才能展示数据。关闭、配置缺失或读写故障返回 503，超过预算返回 429，其他非 2xx 也应视作不可用。
- 请求体示例为 `{"consent":true,"hall":"lab","source":"search"}`。`hall` 可取 `home listen stars soundprint library quotes map lab five stats community`。来源在浏览器本地归类，`source` 可取 `direct internal search social github podcast wechat xiaoyuzhou bilibili other`。来源不可见时用 `direct`，此类也包含隐去来源的访问。

| 返回字段 | 口径 |
|---|---|
| version、timezone、asOf | 版本 1、Asia/Shanghai、读数时间 UTC ISO 字符串 |
| since、today | 首次计数日期或 null、当天日期，均为 YYYY-MM-DD |
| todayPV、totalPV、last30PV | 今日、累计、含今日最近 30 个自然日的浏览量 |
| days | 最近 30 日的 30 个 `{date,pv}`，从早到晚，缺日补零。早于 since 的格子尚未开启统计 |
| heat | 同期 7 行 × 24 列，周一至周日，0 点至 23 点 |
| halls、sources、countries | 同期列表 `[{key,pv}]`，按浏览量降序。空库为 [] |
| provinces | 同期 CN 子集的省级分布，如 `[{"key":"CN-11","pv":5}]`。没有 CN 数据时为 [] |

## 数据边界

- 地域仅表示网络出口的大致位置。自托管默认不启用地域，若开启，仅由可信反代使用本地数据库即时判断。Cloudflare 版只读取平台提供的 [request.cf](https://developers.cloudflare.com/workers/runtime-apis/request/) 中的 country、regionCode 和 region。两种方案均不向外部地理接口发送 IP。统计程序不采集 IP、设备标识、城市、经纬度或精确位置，不设 Cookie，不做指纹，不记录请求日志。
- 只有 country 为 CN 才统计省份。按一级行政区代码或完整名称匹配大陆 31 个省级行政区，返回 `CN-` 加两位数字。无法识别的国家或省份记为 XX。不从城市、语言、来源或网站受众推断地域。管理员从旧结构升级时，已有 CN 计数按未知省份处理。
- [D1 batch](https://developers.cloudflare.com/d1/worker-api/d1-database/) 或 SQLite 事务一次提交日总量和各项计数。小时、展馆、来源、国家和省份各自按日累加，不存逐次事件表或访客表。保留日总数。30 日窗口外的分项在下一次成功上报时清除。长期停用时，由管理员按保留策略清理剩余分项及核查平台备份周期。
- 滚动 30 日内，小于 5 PV 的来源类、国家或地区、省份分别合并到 `merged`，合并项本身可小于 5，不返回原分类。无小样本保护的日总数、时段和展馆仍会变化。阈值不能排除连续比较多个快照所产生的推断风险。
- Origin 与同意字段是浏览器的请求约定，无法证明每次请求都来自真人。过滤常见爬虫、预取和显式拒绝请求，分开限制读写。自托管每个进程、[Cloudflare 限流绑定](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)每个边缘位置各有两个固定预算键，每个键每分钟约 180 次，所有访问者共享，可能误伤高峰流量。根据实际配额调节，异常时先关闭采集。
- Worker 配置关闭调用日志、日志推送与追踪。部署前还要核查账号级 HTTP 日志、Logpush、实时调试、WAF 事件、托管与备份策略。域名代理与静态托管平台仍会处理网络请求，Worker 设置不能代替平台级隐私审查。无法满足数据边界时保持关闭。

## 离线核对

使用 Node.js 24 或 22.13+ 的[内置 SQLite](https://nodejs.org/api/sqlite.html)。在本目录运行 `node --test test.mjs`。测试使用实际建表 SQL 和临时 SQLite，模拟 Cloudflare 绑定、时钟与本机 HTTP 输入，无需网络、密钥或第三方包。覆盖跨年、空库、滚动窗口、31 个省级代码、小样本合并、异常输入、拒绝采集、限流、迁移、重启和事务回滚。有创建 Unix 套接字权限的 Linux 主机可在较短的本地路径下运行 `THF_TEST_SOCKET=1 node --test test.mjs` 检查真实套接字。

## 方案一 · 大陆同源自托管

需要站点管理员能控制官网 HTTPS 反向代理。只有 GitHub Pages 权限时无法运行此方案。管理员先确认主机、域名、数据处理与告知安排。不要在同一域名、同一路径同时启用两套服务。

1. 把本目录复制到站点发布目录以外，例如 `/opt/thf-stats`。应用由独立非特权用户 `thf-stats` 运行。数据库固定在 `/var/lib/thf-stats/pv.sqlite`。假设专用用户、同名组和 Nginx 工作进程组 `www-data` 已就绪。由管理员创建目录，套接字目录在重启后须重建。用服务管理器常驻运行以下 Node 进程。首次仅验证关闭状态。

```sh
sudo install -d -o thf-stats -g thf-stats -m 0700 /var/lib/thf-stats
sudo install -d -o thf-stats -g www-data -m 2750 /run/thf-stats
sudo -u thf-stats env ENABLED=false node /opt/thf-stats/local.mjs
```

2. 将 [nginx.conf.example](nginx.conf.example) 的 location 放进官网原有 HTTPS server。运行 `nginx -t` 核对后由管理员重载。该路径关闭访问日志和缓存，仅通过权限为 0660 的本机套接字连接，不监听 TCP。[禁用原始请求头转发](https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_pass_request_headers)后仅重建规定的字段。不得开启透传、直接开放套接字、用 HTTP 请求头转入 IP 或信任客户端给出的地区。核查外层 CDN、WAF、调试、错误追踪和备份策略。确认其他站点路径不受影响，统计接口在开关关闭时返回 503。
3. 地域功能可保持关闭。需要省级统计时，先确认 Nginx 直接接收访问者连接，未被不可信的转发头改写地址。若有前置 CDN 或代理且尚不能验证链路，保持关闭。由管理员安装 [GeoIP2 模块](https://github.com/leev/ngx_http_geoip2_module)，准备已授权、可离线使用的[含一级行政区的本地 MMDB](https://dev.maxmind.com/geoip/docs/databases/city-and-country/)。仅在 http 块启用示例中的 geoip2 配置，且在 location 中启用两行 X-THF 配置。Nginx 只读取国家和第一级行政区代码，不读取城市或坐标。核对配置后重载并为 Node 增加 `THF_GEO=geoip2`。没有该设置时即使收到内部地区头也一律忽略。
4. 在隔离测试实例检查伪造地区头、跨站来源、拒绝参与和撤回均符合预期。确认前端已部署同意机制，再将进程环境改为 `ENABLED=true`，重启后核对空库和第一笔真实同意访问。不在生产库写测试数据。升级前备份私有数据库，启动时自动按顺序应用迁移。停用时先关闭前端，再以 `ENABLED=false` 重启或将统计路径改为直接返回 503。

## 方案二 · Cloudflare Worker + D1

1. 确认 [Worker Routes](https://developers.cloudflare.com/workers/configuration/routing/routes/) 的前提已具备，包括站点所有者授权、对应 Cloudflare zone 及代理状态。若现有域名未走 Cloudflare 代理，不在此步骤切换 DNS 或改动 Pages。仅绑定 `https://www.x-lab.info/Tech-Human-Future/_stats/*`，保留 GitHub Pages 的其余路径。核查既有路由冲突。
2. 在本目录，使用有权限的 Cloudflare 管理环境与 Wrangler 4.36 或更高版本，创建专用空库。将命令输出的数据库 ID 填入本地 `wrangler.toml`，检查限流命名空间编号在账号内未被占用。不要提交本地配置、凭据或导出的数据。

```sh
wrangler d1 create thf-public-stats
cp wrangler.toml.example wrangler.toml
```

3. 确认库名、目标账号、[迁移](https://developers.cloudflare.com/d1/reference/migrations/)与[日志设置](https://developers.cloudflare.com/workers/observability/logs/workers-logs/)，再执行以下命令。首次发布保持 `ENABLED = "false"`。检查首页及各馆仍能打开，专用接口应返回 503。

```sh
wrangler deploy --dry-run
wrangler d1 migrations apply thf-public-stats --remote
wrangler deploy
```

4. 仅在前端的同意和撤回流程、来源分类、数据说明均确认后，将本地配置改为 `ENABLED = "true"`，再次执行 `wrangler deploy`。从官网访问 `summary`，核对首次返回的空库结构。检查拒绝或撤回时没有 POST。使用一次明确同意的真实浏览确认 204 和相应计数，不向生产库伪造访问。
5. 停用时先关闭前端上报，再将开关改回 `"false"` 并重新发布。删除 Worker 路由前确认后续请求不会原样落到静态站。回滚不需要移除任何 Pages 文件或删除数据库。

## 前端开关与发布检查

1. 静态站可在 [来访足迹](https://www.x-lab.info/Tech-Human-Future/stats.html) 独立查看说明，`#demo` 只显示本地模拟数据。前端的 [site/assets/visits.js](../site/assets/visits.js) 和后端的 `ENABLED` 初始均为关闭。前端关闭时不请求统计服务。后台仅处理官网特定路径，网页与统计程序必须通过同一域名对外提供服务。
2. 大陆主机可参考 [thf-stats.service.example](thf-stats.service.example)。校对 Node.js 路径、应用目录和 Nginx 进程组。用临时测试库先通过 `THF_TEST_SOCKET=1 node --test test.mjs`。在主机的 `/etc/thf-stats.env` 设 `ENABLED=true`，如已配置本地地理库，再单列 `THF_GEO=geoip2`。勿把实际环境文件入库。应用只监听 Unix 套接字。Nginx 验证时应确认不会透传任意地理或客户端地址头。检查服务的日志、缓存和网络出口 IP 保留策略，别让其他层记录原始请求。
3. 后端就绪并复核告知后，先检查 `GET /Tech-Human-Future/_stats/summary` 的北京时间、空库和低频合并。正式站前端最后一步是将 [site/assets/visits.js](../site/assets/visits.js) 的 `const enabled=false;` 改成 true，更新所有引用该脚本的页面版本参数后同批发布。先在隔离环境验证拒绝、同意、刷新、撤回与 DNT/GPC。停用时先关闭后端，再恢复前端关闭值。浏览器中清除本站数据可删除参与选择。
4. 统计按页面打开计数，切换同一页的锚点不新增。拒绝或未选择时不发 POST。仅在明确同意、当前文档可见且非预渲染时上报。统计页仅为呈现公开数据读取汇总。DNT/GPC 会阻止上报。浏览器本地设置不可用时，选择仅当页有效。
5. 可在看板生成形如 `index.html?via=wechat` 的分享链接。仅按白名单渠道覆盖来源。没有标记时在浏览器中归类来源域名，内嵌应用和不传来源的链接可能记为“直接或未知”。链接转发也会保留原标记，因此反映的是分享入口。地区表示网络出口，不解释为实际居住地。
6. 仓库根目录运行 `node --test tests/visits.cjs tests/footprints.cjs analytics/test.mjs`。提交公开版本前还需在目标环境核对反向代理、服务目录权限和 Nginx 实际配置。
