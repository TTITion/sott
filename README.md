<p align="center">
  <img src="assets/banner.jpg" alt="Sott — Tuned To Quiet" width="900" />
</p>

<p align="center">
  <strong>简体中文</strong>（默认） | <a href="README.en.md">English</a>
</p>

# Sott · Tuned To Quiet

> 原名 **RainZen（听雨）**，仓库已更名为 **`TTITion/sott`**（公开）。镜像名、环境变量、卷名、数据库/日志、Cookie、本地存储键与内部标识符已统一为 **`sott`**。

上游项目：[remvze/moodist](https://github.com/remvze/moodist)（基础项目）· [wheesys/moodist](https://github.com/wheesys/moodist)（参考分支）。

**Sott**（*Tuned To Quiet*）是一个**自托管**的自然声景助眠与冥想声音混音应用，默认主视觉文案为 **云舒雨落，静谧自成**。它收录 84 个精心挑选的自然与环境声音，采用深邃曜夜蓝与天青/暖金微光交织的双主题轻量玻璃视觉体系（四标签页：概览 / 混音台 / 声景库 / 工具 + 全幅画报主图 + 实时频谱），完整支持简体中文与英文，并可选开启账号，把声音组合、偏好设置与工具卡片布局保存到自己的服务器、在不同设备间同步。它是基于 Maze 的 [Moodist](https://github.com/remvze/moodist) 构建的独立分支；Sott 品牌、插画与透明图标包是随仓库提供的原创品牌资产（见 `brand/`）。

> **开发者请看 [docs/PROJECT.md](docs/PROJECT.md)**：当前架构、设计 token、场景图文联动接入步骤、工具布局接口、安全策略、测试与发布流程。

## 品牌视觉

- **名称与标语**：**Sott**（缩写 `ST`）源自意大利语音乐术语 *sotto voce*（轻声、压低音量），隐喻在嘈杂的数字生活里把外界音量缓缓调低；中文名**素听**取“素净、纯粹、无冗杂修饰”之意；标语 **Tuned To Quiet**（调谐至静谧）将自然雨声与环境音视作精密调音的过程。
- **图形与组合标识**：主标识由 **5 列垂直圆角柱体**构成对称菱形（无拟物高光与复杂渐变，`16×16` 到大图均清晰）：左右次列反向“上长下短 / 上短下长”切分模拟雨滴与声波节奏，中心主柱断开嵌入一枚暖琥珀圆点（呼应播放胶囊居中暖金圆点）。顶栏采用 **B1 组合标识**（`48px` 内联双主题 SVG + `8px` 间距 + 双行 `Oxanium` 字标 **`Sott`** / **`Tuned To Quiet`**，`o` 高亮琥珀色）。
- **交互与排版**：未播放时频谱保持静止基线，播放后由真实 Web Audio FFT 频段能量驱动圆点跳动并自然回落；悬浮栏与播放胶囊采用 `backdrop-filter` 磨砂玻璃配合柔和环境光晕（页内卡片使用轻量半透玻璃以保持性能）；品牌字标自托管 `Oxanium`，正文采用 `Inter` / 系统中文无衬线体，数字采用 `JetBrains Mono` 等宽字体。

核心品牌色板（暗色 Obsidian / 亮色 Alabaster）：

| 语义角色 | 暗色 · Obsidian Dark | 亮色 · Alabaster Light | 用途说明 |
|---|---|---|---|
| Background | `#080B10` | `#F3F5F8` | 页面主背景 |
| Surface | `#0F151E` | `#FFFFFF` | 卡片、顶栏与胶囊基底 |
| Brand Cyan（`--brand-cyan` / `--color-accent`） | `#38BDF8` | `#0369A1`（标识 `#0284C7`） | 雨束副柱、激活态与高亮 |
| Core Structure（`--brand-core`） | `#F1F5F9` | `#0F172A` | 中心主柱与主标题文字 |
| Focal Amber（`--brand-amber` / `--color-amber`） | `#F5B041` | `#D97706` | 标识中心圆点、字母 `o` 与主按钮/保存语义 |

默认主题为暗色模式（Obsidian），主题菜单保留浅色（Alabaster）与跟随系统选项。透明图标源自 `brand/transparent-icon-pack/`：浏览器标签图标（ICO/PNG/SVG）、**PWA 清单图标（`/assets/pwa/*.png`）** 与 **Apple Touch 图标（`#080b10` 暗底 180px）** 均默认使用**暗色系列**（内部白色笔画）。`pnpm brand:assets` 同步图标到 `public/` 并重生成 OG 图与 README 横幅；`pnpm hero:art` 将 `assets/hero-art/` 的 16 张母图导出为 `public/images/hero/<skin>/<key>-{960,1440}.webp`。界面另提供「图案风格」切换（日系漫画 / 3D 黏土微缩，默认 `manga`），并通过 `theme-color` 让地址栏/状态栏底色随主题同步。

## 功能

- **84 个精心挑选的环境声音**，分为 8 类，可在「声景库」浏览、「混音台」自由混音；内置 6 个多元素预设（SC-01 雨夜书房、SC-02 都市雨夜、SC-03 夜行列车、SC-04 山寺听雨、SC-05 溪畔篝火、SC-06 晨林鸟语）和 8 个可自由调整的经典场景（自然现场 4 + 人类场合 4）。
- **完整双语界面**：简体中文（`/`，默认）与英文（`/en`，另保留 `/zh` 作为中文别名）。根路径 `/` 会读取浏览器语言，英文环境自动跳转 `/en`；覆盖所有弹窗、提示、错误信息和声音名称。
- **本机优先的预设**：声音组合保存在浏览器本地，并自动迁移原版 Moodist 的预设格式。
- **可选的云端混音**：注册账号后，可把当前声音组合保存、重命名、播放、删除到自托管服务器上的 SQLite 数据库，换设备登录即可继续使用；游客模式无需账号。
- **分享声音组合**：通过链接分享，兼容原版 Moodist 的旧 `?share=` 链接。
- **Hero 播放大按键与实时频谱**：卡片玻璃播放胶囊（左侧 21 点滴落式频谱槽、中间固定宽度标签、右侧圆形播放/暂停键），沿用声景卡片的表面、内嵌玻璃槽与控件 token（无独立配色与模糊）。空闲与播放两态胶囊与频谱槽尺寸一致、始终绘制 21 个频率点；播放时圆点按真实频谱在弹簧重力下弹起再回落中线，暂停即归位，空闲与「减少动态效果」下保持静态不耗帧。混音台只保留声轨，工具卡片全部集中在「工具」页。
- **工具标签页**：顶部第四标签「工具」以三列网格收纳 9 个静心工具（睡眠定时器、倒计时、便签、待办清单、4-7-8 呼吸引导「圆钮点击启停 + 圆内逐秒倒数」、双耳节拍、等时音、Lofi 音乐播放器、音乐电台），不分组，任意卡片可拖拽自由排序（触屏设备拖拽手柄加大，拖到视口上下边缘会自动滚动列表）、自由增减；游客存本地，登录后通过 `GET/PUT /api/tools-layout` 同步到服务端。工具的开始/停止/添加按钮、电台播放键、滑块与复选框统一为玻璃 + 天青强调色（不再使用金色，运行态为实心强调色）。主菜单精简为语言/主题、预设/随机/分享、设置/快捷键/关于三组。
- **概览「我的预设」**：快捷声景旁提供「快捷声景 / 我的预设」切换，未登录显示本机保存方案，登录后同时显示云端与本机方案；混音台「添加声轨 / 清空」和「恢复场景」旁均可直接打开保存方案弹窗。
- **场景图文联动与两套图案风格**：主图、环境光晕、标题与简介由 `scene-images.ts` / `scene-content.ts` 注册表统一解析，切换预设/场景时交叉淡入。未选声轨、经典场景与未显式选择的默认预设使用默认主图「云舒雨落 / 静谧自成」；6 个快捷声景各有专属主图与短标题；自定义混音与已保存方案使用自定义主图「随心混响 / 自在听雨」。16 张母图（漫画 / 黏土两种风格 × 8 主题）导出为 960/1440 两档 WebP，首帧只下载当前风格。
- **PWA**：支持安装到桌面；Service Worker 仅预缓存应用壳（约 1.40 MB，78 项），约 104 MB 声音库与 Hero WebP 图在首次使用时按需获取并按条目缓存；提供深色、浅色、跟随系统主题，主题色同步到地址栏与安装后的状态栏。
- **单容器自托管**：一个 Node 进程同时提供预渲染页面与运行时 API，数据保存在挂载的 SQLite 数据卷中。
- **可读日志与自动轮转**：访问日志（IP、方法、路径、状态码、耗时）以及注册/登录/退出和云端混音变更事件输出为便于阅读的单行文本（`LOG_FORMAT=pretty`，日志采集器可改用 `json`）；在 Docker 中日志同时写入挂载卷 `sott-logs` 的 `/app/logs/sott.log`，并按 `LOG_MAX_SIZE`（单文件轮转大小）与 `LOG_MAX_TOTAL_SIZE`（日志总大小上限）自动轮转、清理最旧的归档；时间戳默认 `Asia/Shanghai`，可通过 `TZ` 调整。

## 本地开发

环境要求：**Node.js ≥ 22.12**（推荐 Node 24）以及 **pnpm 10.18**。

```bash
pnpm install
pnpm dev
```

打开 http://localhost:4321。数据库会自动创建在 `data/sott.db`。

生产构建与启动：

```bash
pnpm build
HOST=0.0.0.0 PORT=8080 SITE_URL=http://localhost:8080 node ./server.mjs
```

生产入口 `server.mjs` 会托管构建产物，并把可读日志写入 stdout/stderr；设置 `LOG_DIR` 后还会同时写入按大小轮转的日志文件，`LOG_FORMAT=json` 可切换为 JSON Lines（详见[容器日志](#容器日志)）。

## 使用 Docker 自托管

仓库提供两份 Compose 文件：

- [`docker-compose.example.yml`](docker-compose.example.yml)：推荐用户部署使用，直接拉取 GitHub Container Registry 上预构建的多架构镜像，并把 SQLite 数据与日志分别保存在 `sott-data`、`sott-logs` 数据卷中。
- [`docker-compose.yml`](docker-compose.yml)：使用当前源码通过 `Dockerfile` 本地构建镜像；需要修改代码或自行写入不同 `SITE_URL` 时使用。

### 使用预构建镜像部署

```bash
docker compose -f docker-compose.example.yml up -d
curl http://localhost:8080/api/health
```

打开 `http://localhost:8080`（或你配置的 `SITE_URL`）。可以通过 Compose 同目录下的 `.env` 或导出的环境变量传入配置。`SOTT_VERSION`（默认 `0.4.1`，覆盖镜像标签）与 `SOTT_PORT`（默认 `8080`，映射到容器 `8080` 的宿主机端口）是 Compose 侧的变量；下表中的所有运行时变量都可以写进 `.env`。停止服务使用 `docker compose -f docker-compose.example.yml down`（只有同时想删除 SQLite 数据卷与日志卷时才加 `-v`）。

### 预构建镜像（GitHub Container Registry）

镜像按版本标签（tag）发布，当前版本为 **0.4.1**：

```bash
docker pull ghcr.io/ttition/sott:0.4.1
docker run -d --name sott -p 8080:8080 \
  -e SITE_URL=http://localhost:8080 \
  -v sott-data:/app/data \
  -v sott-logs:/app/logs \
  ghcr.io/ttition/sott:0.4.1
```

每个版本都是面向 **`linux/amd64` 与 `linux/arm64`** 的多架构镜像，`docker pull` 会自动选择与当前主机匹配的架构（适用于 x86_64 服务器、64 位 ARM 服务器、64 位树莓派以及 Apple Silicon 上的 Docker Desktop）。推送 `v*` 标签（例如 `v0.4.1`）后，会在两种架构上运行 CI、构建并冒烟测试镜像，推送为 `ghcr.io/ttition/sott:<版本号>`（去掉前缀 `v`，同时更新 `latest`），并创建带自动生成说明与源码归档的 GitHub Release。已发布的标签见[容器包页面](https://github.com/TTITion/sott/pkgs/container/sott)。

发布新版本时，先更新 `package.json` 中的 `version` 并提交，然后打标签推送：

```bash
git tag -a v0.4.1 -m "Sott 0.4.1"
git push origin v0.4.1
```

### 从源码构建并启动（Docker Compose）

```bash
cp .env.example .env
# 把 SITE_URL 设为用户实际访问的地址，例如 https://sott.example.com
docker compose up -d --build
curl http://localhost:8080/api/health
```

这里的 `SITE_URL` 与 `PUBLIC_REPO_URL` 是本地构建参数，修改后需要重新构建镜像。SQLite 数据保存在 `sott-data` 卷的 `/app/data` 中，日志文件保存在 `sott-logs` 卷的 `/app/logs` 中，重启容器或重建镜像都不会丢失。

### Docker 镜像参数

**容器基础参数**

| 参数 | 默认值 | 说明 |
|---|---|---|
| 镜像 | `ghcr.io/ttition/sott:<版本号>` | 按版本标签发布的多架构镜像，例如 `0.4.1` 与 `latest`，支持 `linux/amd64` 和 `linux/arm64`。 |
| 暴露端口 | `8080`（`PORT`） | 容器内 HTTP 端口，可用 `-p 8080:8080` 或 `SOTT_PORT` 映射到宿主机。 |
| 数据卷 | `/app/data`（`DATA_DIR`） | 保存 `sott.db` 以及 SQLite 的 WAL/SHM 文件；请持久化此路径，并且只运行单个副本（SQLite 为本地文件）。 |
| 日志卷 | `/app/logs`（`LOG_DIR`） | 保存当前日志 `sott.log` 与轮转归档 `sott-<UTC 时间戳>.log`；compose 示例已挂载 `sott-logs` 卷，按 `LOG_MAX_SIZE` / `LOG_MAX_TOTAL_SIZE` 自动轮转。 |
| 运行用户 | `sott`（uid `1001`，gid `1001`） | 容器以非 root 用户运行；若改为宿主机目录挂载，宿主机目录需要对 uid `1001` 可写。 |
| 健康检查 | 每 30 秒请求 `GET /api/health` | 镜像内置健康检查（启动等待 20 秒、超时 5 秒、重试 3 次）；`/api/health` 会检查数据库连通性。 |
| 运行环境 | Node 24 Alpine + 仅生产依赖 | 启动命令为 `node ./server.mjs`（可读日志/JSON 可选 + 轮转文件日志 + Node 独立服务），镜像内已设置 `NODE_ENV=production`。 |

**构建参数**（仅在使用 `Dockerfile` 构建镜像时生效；GHCR 预构建镜像已经写入）：

| 参数 | 默认值 | 说明 |
|---|---|---|
| `SITE_URL` | `http://localhost:8080` | 预渲染中英文 HTML 时写入 canonical、hreflang 与 Open Graph 标签的基础地址；修改后需重新构建镜像或发布新标签。官方发布工作流读取仓库变量 `SITE_URL`，未设置时回退为 `http://localhost:8080`。 |
| `PUBLIC_REPO_URL` | 空 → 上游 Moodist | “查看源码”链接的目标地址，构建时写入静态页面。官方 GHCR 镜像将其设为 `https://github.com/TTITion/sott`。 |

**运行时环境变量**

| 变量 | 默认值 | 说明 |
|---|---|---|
| `SITE_URL` | 镜像未设置；示例 compose 中为 `http://localhost:8080` | 运行时使用的对外地址：以 `https://` 开头时自动启用 `Secure` Cookie 并返回 HSTS，同时作为同源校验的预期来源（优先于转发请求头）。通过 HTTPS 反向代理访问时请设为实际的 `https://` 地址。它不会改写预渲染页面中的 canonical/OG 地址（见上方构建参数）。 |
| `TZ` | `Asia/Shanghai` | 容器与全部日志时间戳使用的 IANA 时区，例如 `UTC`、`Europe/Berlin`、`America/New_York`。非法值会回退到 `Asia/Shanghai` 并输出 `server.timezone.invalid` 警告。可在 `.env` 中设置 `TZ=Europe/Berlin`，或在 Compose 的 `environment` 下修改 `TZ`。 |
| `LOG_LEVEL` | `info` | 日志最低级别：`debug`、`info`、`warn` 或 `error`。`debug` 还会记录 `/api/health` 健康检查；警告和错误在终端写入 stderr。 |
| `LOG_FORMAT` | `pretty` | 日志格式：`pretty` 为便于人阅读的单行文本（`时间 [标签] 级别 内容`，输出到终端或 `LOG_COLOR=always` 时带颜色）；`json` 为每行一个 JSON 对象，适合日志采集器。 |
| `LOG_COLOR` | Docker 与 compose 默认 `always`，其余 `auto` | `pretty` 日志的 ANSI 颜色：`auto`（仅 TTY 且未设置 `NO_COLOR`）、`always`（管道输出也着色，便于 `docker logs -f` 查看）、`never`。写入 `LOG_DIR` 的日志文件始终不含 ANSI 转义符。 |
| `LOG_DIR` | 镜像与 compose 中为 `/app/logs`；未设置时不写文件 | 轮转日志文件的目录。compose 已把 `sott-logs` 卷挂载到 `/app/logs`；留空则只输出到 stdout/stderr。目录不可写时自动回退为仅输出到 stdout/stderr。 |
| `LOG_MAX_SIZE` | `10m` | 单个日志文件的轮转大小：`sott.log` 再写入一行就会超过该值时，重命名为 `sott-<UTC 时间戳>.log` 并新建文件。接受 `512k`、`10m`、`1g` 或纯字节数（1k = 1024 字节）。 |
| `LOG_MAX_TOTAL_SIZE` | `50m` | 日志目录内（当前文件 + 轮转归档）的总大小上限；超出时从最旧的归档开始删除。小于 `LOG_MAX_SIZE` 时按 `LOG_MAX_SIZE` 处理。 |
| `DATA_DIR` | `/app/data` | SQLite 数据库所在目录；修改后请把持久化卷挂载到新路径。 |
| `SOTT_DB_PATH` | `$DATA_DIR/sott.db` | 显式指定数据库文件路径，管理脚本同样会读取；修改后请保持在挂载的数据卷内。 |
| `HOST` | `0.0.0.0` | 容器内监听地址；保持 `0.0.0.0` 才能通过端口映射访问。 |
| `PORT` | `8080` | 容器内监听端口；修改后同步调整端口映射（健康检查会自动跟随 `PORT`）。 |
| `ALLOW_REGISTRATION` | `true` | 是否开放 `POST /api/auth/register`。创建完账号后可设为 `false`（也接受 `0`、`no`、`off`）关闭公开注册，已有账号仍可正常登录。 |
| `SESSION_TTL_DAYS` | `30` | 登录会话有效天数，范围限制为 1–365。 |
| `TRUST_PROXY` | `false` | 是否信任反向代理传来的 `X-Forwarded-For`、`X-Real-IP`、`X-Forwarded-Host`、`X-Forwarded-Proto`，用于识别客户端 IP、限流、访问日志、同源校验与 HSTS 判断。默认 `false`：直接暴露到公网时忽略全部转发请求头，IP 日志与限流使用直连 socket 地址。仅在由你控制、且会设置或覆盖这些请求头的反向代理后设为 `true`；开启后客户端 IP 取 `X-Forwarded-For` 的**最后一个**地址（即代理追加的真实来源，缺少时回退 `X-Real-IP`），客户端自行填写的靠前条目不会被采信。 |
| `COOKIE_SECURE` | 按 `SITE_URL` 自动判断 | 强制设置会话 Cookie 的 `Secure` 属性（`true`/`false`）。通常保持未设置（`SITE_URL` 以 `https://` 开头时自动启用），不要设置为空值。 |
| `BCRYPT_COST` | `12` | bcrypt 成本因子，范围 4–15；非法或越界值回退为 12（测试环境为 4）。数值越高注册/登录越慢，密码哈希越强。 |
| `MAX_MIXES_PER_USER` | `100` | 每个账号可保存的云端混音上限，限制为 1–1000。 |
| `RATE_LIMIT_LOGIN_MAX` | `30` | 同一客户端 IP 在 10 分钟滑动窗口内允许的登录失败次数上限。 |
| `RATE_LIMIT_LOGIN_USER_MAX` | `10` | 同一用户名（不区分大小写）在 10 分钟滑动窗口内允许的登录失败次数上限。 |
| `RATE_LIMIT_REGISTER_MAX` | `10` | 同一客户端 IP 每小时允许的注册尝试次数上限。 |

将某个 `RATE_LIMIT_*` 设为 `0`（或负数）可关闭对应限流检查。管理脚本还会读取 `SOTT_DB_PATH` 与 `SOTT_NEW_PASSWORD`（仅 `reset-password` 使用），运行中的服务不需要它们；`SMOKE_BASE_URL` 只供本地冒烟测试脚本使用。

使用 HTTPS 时，建议在 Caddy、Nginx 或 Traefik 终止 TLS，转发到容器 `8080` 端口，同时设置 `SITE_URL=https://…` 与 `TRUST_PROXY=true`。反向代理必须设置或覆盖 `X-Forwarded-For`（例如 Nginx 的 `$proxy_add_x_forwarded_for` 追加真实客户端地址，Caddy 默认追加）、`X-Forwarded-Host` 与 `X-Forwarded-Proto: https`；应用取 `X-Forwarded-For` 最后一跳作为客户端 IP，并据此限流与记录日志。HTTPS 部署（`SITE_URL=https://…`、`COOKIE_SECURE=true` 或可信代理传入 `X-Forwarded-Proto: https`）会返回 `Strict-Transport-Security: max-age=15552000`，会话 Cookie 带 `Secure`；纯 HTTP 部署不返回 HSTS。所有响应都会带上 `Permissions-Policy: camera=(), microphone=(), geolocation=()`。使用预构建镜像搭配正式域名时，请先设置仓库变量 `SITE_URL` 再发布标签（或使用 `docker build --build-arg SITE_URL=https://…` 自行构建）；仅在运行时传入 `SITE_URL` 只会影响 Cookie、HSTS 与同源校验，不会改变预渲染页面里的 canonical/OG 地址。

### 容器日志

默认输出**便于人阅读的单行文本**到 stdout/stderr（`docker logs` / `docker compose logs` 直接可读），同时在镜像与 compose 中写入挂载卷 `sott-logs` 里的 `/app/logs/sott.log`：

```bash
docker compose -f docker-compose.example.yml logs -f sott
# 或直接查看持久化日志文件（轮转后旧内容在 /app/logs/sott-<UTC 时间戳>.log）
docker compose -f docker-compose.example.yml exec sott tail -f /app/logs/sott.log
```

日志示例：

```text
2026-12-20 09:52:47.120 [SERVER  ] INFO   listening on http://0.0.0.0:8080 · timezone Asia/Shanghai · level info · trust proxy off · logFormat=pretty logFile=/app/logs/sott.log
2026-12-20 09:52:49.398 [HTTP    ] INFO   GET /zh 200 · 4ms · 203.0.113.10 · Chrome 159 / Windows
2026-12-20 09:52:52.789 [AUTH    ] INFO   auth.login.success · ip=203.0.113.10 userId=1 username=alice
2026-12-20 09:52:54.012 [AUTH    ] WARN   auth.login.failure · ip=203.0.113.10 reason=INVALID_CREDENTIALS username=alice
2026-12-20 09:52:59.345 [API     ] ERROR  api.error · error="Error: boom"
```

- 每行结构为 `日期 时间 [标签] 级别 内容`：`[标签]` 为事件分类（`[HTTP    ]`、`[SERVER  ]`、`[AUTH    ]`、`[MIX     ]`、`[TOOLS   ]`、`[SETTINGS]`、`[API     ]`）；级别为 `INFO`、`WARN`、`ERROR` 或 `DEBUG`（警告与错误写入 stderr）。访问日志显示为 `方法 路径 状态码 · 耗时 · 客户端 IP · 浏览器主版本 / 系统`——控制台里的 User-Agent 会被简化（如 `Edge 159 / Android`、`curl 8`），`LOG_FORMAT=json` 与 JSON 字段仍保留原始值。其余事件为 `事件 · key=value` 字段（含空格的值加引号）。颜色（2xx/3xx 绿、4xx/WARN 黄、5xx/ERROR 红以及彩色标签）在终端自动启用，设置 `LOG_COLOR=always` 可强制着色（Docker 镜像默认，`docker logs -f` 直接显示颜色）；写入日志文件的内容与终端一致但不带 ANSI 转义符。
- **轮转与大小限制**：`LOG_DIR` 下的当前文件为 `sott.log`；当再写入一行就会超过 `LOG_MAX_SIZE`（默认 `10m`，轮转大小）时，文件被重命名为 `sott-<UTC 时间戳>.log` 并新建 `sott.log`。当前文件与全部归档的总大小不超过 `LOG_MAX_TOTAL_SIZE`（默认 `50m`，日志大小上限），超出时自动删除最旧的归档。两项均可在 `.env` 或 compose 的 `environment` 中调整（如 `LOG_MAX_SIZE=5m`、`LOG_MAX_TOTAL_SIZE=30m`），接受 `512k`、`10m`、`1g` 或纯字节数（1k = 1024 字节）。`LOG_MAX_TOTAL_SIZE` 小于 `LOG_MAX_SIZE` 时按 `LOG_MAX_SIZE` 处理（只保留当前文件）。
- **JSON 模式**：需要接入日志采集器时设置 `LOG_FORMAT=json`，stdout/stderr 与日志文件都会改为每行一个 JSON 对象（字段即下表各列），例如：
  ```json
  {"time":"2026-12-17T11:32:35.456+08:00","level":"info","event":"http.request","method":"GET","path":"/zh","status":200,"durationMs":5,"ip":"203.0.113.10","userAgent":"Mozilla/5.0 ..."}
  ```
  不使用 Docker 时，只有显式设置 `LOG_DIR` 才会写日志文件；`LOG_DIR` 未设置或留空时仅输出到 stdout/stderr。目录不可写或写入失败时服务不会退出，只在 stderr 提示一次并继续仅输出到 stdout/stderr。

| 事件 | 级别 | 主要字段 |
|---|---|---|
| `server.start`、`server.stop` | info | `host`、`port`、`timeZone`、`logLevel`、`trustProxy`；停止事件包含 `signal` |
| `http.request` | info（健康检查为 debug） | `method`、`path`、`status`、`durationMs`、`ip`、`userAgent`；静态资源不记录，客户端提前断开时额外带 `aborted` |
| `http.error`、`api.error` | error | `error`；HTTP 错误还包含 `method`、`path`、`ip` |
| `auth.register.success` | info | `userId`、`username`、`ip` |
| `auth.register.failure` | warn | `ip`、`username`（有提供时）、`reason` |
| `auth.login.success` | info | `userId`、`username`、`ip` |
| `auth.login.failure` | warn | `ip`、`username`（有提供时）、`reason` |
| `auth.logout`、`auth.logout.failure` | info / warn | `ip`、`userId`、`username` / `ip`、`reason` |
| `mix.create`、`mix.update`、`mix.delete` | info | `userId`、`mixId`、`ip`，以及 `name`、`soundCount`、`nameChanged`、`snapshotChanged` |
| `mix.unreadable`、`auth.session.*` | error | `error` 与相关账号或混音标识 |

- 不会记录查询字符串、请求体、密码与会话令牌。IP 在 `TRUST_PROXY=true` 时取反向代理追加的 `X-Forwarded-For` 最后一个地址（缺少时回退 `X-Real-IP`），否则使用直连 socket 地址。
- 时间戳默认 `Asia/Shanghai`；在 `.env` 或 Compose 中把 `TZ` 改成任意 IANA 时区（例如 `TZ=Europe/Berlin`、`TZ=UTC`）并重启即可，非法时区会回退到 `Asia/Shanghai`。
- `LOG_LEVEL=debug` 会额外记录 `/api/health` 访问，默认 `info` 下隐藏，避免容器健康检查刷屏。

## 账号、隐私与数据

- **游客模式**：选择的声音、收藏、本机预设、主题、便签、待办都只保存在浏览器 localStorage，不需要账号，也不会上传到服务器。
- **可选账号**：服务器 SQLite 只保存用户名、bcrypt 密码哈希、云端混音（`{version: 1, sounds: {…}}`）与会话记录。不收集邮箱，不提供找回密码流程。
- 登录状态使用随机令牌，放在 `HttpOnly`、`SameSite=Lax` 的 Cookie（`sott_session`）中；HTTPS 部署（`SITE_URL=https://…` 或 `COOKIE_SECURE=true`）会附加 `Secure`，并返回 `Strict-Transport-Security`；数据库只保存令牌的 SHA-256 哈希。退出登录会立即吊销当前会话。
- 只有在你主动使用相关功能时才会产生外部连接：音乐电台（Radio Browser API、电台音频流与台标）以及 Lofi YouTube 播放器。字体在构建时打包，不依赖运行时外部字体服务。

### 备份与恢复

```bash
# 在源码目录中执行，或在挂载了数据卷的容器内执行
pnpm backup --db /path/to/sott.db --out backups/sott-backup.db
```

恢复时先停止服务，用备份文件替换 `sott.db`（同时删除旧的 `sott.db-wal` 与 `sott.db-shm`），再启动服务。

### 管理脚本

在源码目录中通过 pnpm 执行，或在运行中的容器内用 `node` 执行（精简镜像不含 pnpm，容器内已设置 `DATA_DIR=/app/data`）：

```bash
# 重置某个账号的密码并吊销其全部会话（密码从环境变量读取，不会打印）
SOTT_DB_PATH=./data/sott.db SOTT_NEW_PASSWORD='新密码至少8位' pnpm reset:password <用户名>

# 从 wheesys/moodist 的 SQLite 数据库导入账号与混音
pnpm migrate:wheesys --source /path/to/wheesys/data/users.db --target ./data/sott.db --dry-run
pnpm migrate:wheesys --source /path/to/wheesys/data/users.db --target ./data/sott.db
```

在由 `docker-compose.example.yml` 启动的容器内执行示例：

```bash
docker compose -f docker-compose.example.yml exec sott node scripts/backup-db.mjs --out /app/data/backups/sott-backup.db
docker compose -f docker-compose.example.yml exec -e SOTT_NEW_PASSWORD='新密码至少8位' sott node scripts/reset-password.mjs <用户名>
```

迁移脚本会保留原密码哈希（下次登录时自动升级到更高成本）、把旧数据中 `0–1` 或 `0–100` 两种音量约定统一归一化、丢弃当前不存在的声音 ID，并且可以重复执行而不会重复导入。导入到全新目标库时会写入 `user_version = 1`，首次启动服务将自动执行 v2（工具布局表）与 v3（云端设置表）迁移；已升级到更高版本的数据库不会被改动。wheesys 的每个声音速度、音调/速率与随机效果字段不在 Sott 的混音格式内，不会迁移。使用 `--skip-test-users` 可跳过以 `test`、`testuser` 或 `jwt` 开头的测试账号。

## 混音格式与 API

本机预设、分享链接与云端混音共用同一个带版本的快照结构：

```ts
type MixSnapshotV1 = {
  version: 1;
  sounds: Record<string, { volume: number; oscillate?: boolean }>; // volume 范围 0–1
};
```

分享链接保持向后兼容：只有音量的组合仍然编码为旧版 `{"声音ID": 0.5}` 形式；使用了 **Swell（音量起伏）** 的组合则使用带版本的快照。旧版 `moodist-presets`（v0/v1）本地数据会自动迁移为 v2 快照。

| 方法 | 路径 | 说明 |
|---|---|---|
| `GET` | `/api/health` | 数据库存活检查。 |
| `POST` | `/api/auth/register` | `{username, password}` → 201 并设置会话 Cookie。 |
| `POST` | `/api/auth/login` | `{username, password}` → 200 并设置会话 Cookie。 |
| `POST` | `/api/auth/logout` | 吊销当前会话。 |
| `GET` | `/api/auth/me` | 当前登录用户，未登录返回 401。 |
| `GET` / `POST` | `/api/mixes` | 列出或创建自己的云端混音。 |
| `GET` / `PATCH` / `DELETE` | `/api/mixes/:id` | 读取、重命名/替换、删除自己的混音。 |
| `GET` / `PUT` | `/api/tools-layout` | 读取或保存当前账号的工具卡片布局（`{ layout: string[] }`，9 个工具 ID 的有序列表，可含空数组）。 |
| `GET` / `PUT` | `/api/settings` | 读取或保存当前账号的云端同步设置（`{ settings: { globalVolume, alarmVolume, artStyle, language, theme } }`；尚未保存时 `GET` 返回 `settings: null`，`PUT` 需登录并校验同源）。 |

API 错误统一返回与语言无关的错误码（如 `INVALID_CREDENTIALS`、`INVALID_SNAPSHOT`、`MIX_LIMIT_REACHED`），由前端翻译。写接口要求 `Content-Type: application/json`，并在带有 `Origin` 时校验同源（预期来源为 `SITE_URL`，未设置且 `TRUST_PROXY=true` 时使用代理转发的 `X-Forwarded-Host`/`X-Forwarded-Proto`）；JSON 请求体上限为 64 KB，超限（包括无 `Content-Length` 的分块上传）返回 `413 PAYLOAD_TOO_LARGE`。

## 在线运行与发布

- **GitHub 仓库 + Actions**：GitHub 适合托管代码和持续集成。推送与 Pull Request 会自动执行格式检查、类型检查、单元测试、生产构建与 API 冒烟测试（见 `.github/workflows/ci.yml`）。推送版本标签（`v*`）还会触发 `.github/workflows/docker-publish.yml`，构建、冒烟测试并发布多架构（`linux/amd64`、`linux/arm64`）镜像 `ghcr.io/<owner>/<repo>:<版本号>`，同时创建包含源码归档的 GitHub Release（请先在仓库 Variables 中设置 `SITE_URL` 为公开访问地址）。
- **完整应用（含账号与云端混音）**：需要常驻 Node 进程以及能够持久化 `sott.db` 的数据卷。可将仓库自带的 `Dockerfile` 或 GHCR 镜像部署到支持数据卷的容器平台（小型 VPS、Render、Railway、Fly.io 等），设置 `SITE_URL`，把持久卷挂载到 `/app/data`，并保持单副本运行（除非把 SQLite 换成网络数据库）。
- **GitHub Pages**：Pages 只能托管静态文件，可以用来发布纯展示页，但账号登录与云端混音接口无法工作。完整体验请使用容器部署。

## 开发命令

| 命令 | 用途 |
|---|---|
| `pnpm dev` | 启动 Astro 开发服务器。 |
| `pnpm build` | 预渲染中英文页面，并构建 Node 服务产物与 PWA。 |
| `pnpm start:prod` | 启动构建后的生产服务，输出可读日志；设置 `LOG_DIR` 时同时写入轮转日志文件（需先执行 `pnpm build`）。 |
| `pnpm typecheck` | `astro check`（Astro + TypeScript 类型检查）。 |
| `pnpm test` | Vitest 单元测试（混音格式、迁移、校验、数据库、限流、HTTP 安全、i18n 一致性）。 |
| `pnpm check` | Biome 代码与格式检查。 |
| `pnpm smoke:api` | 对运行中的服务执行接口冒烟测试（`SMOKE_BASE_URL`，默认 `http://127.0.0.1:8080`）。 |
| `pnpm brand:assets` | 从 `brand/transparent-icon-pack/` 同步图标到 `public/`，生成 Apple Touch 图标，并从 `assets/hero-art/manga-default.webp` 重新生成 OG 图与 README 横幅。 |
| `pnpm hero:art` | 把 `assets/hero-art/` 的 16 张 16:9 母图导出为 `public/images/hero/<skin>/` 下的 960/1440 响应式 WebP。 |

```bash
SMOKE_BASE_URL=http://127.0.0.1:8080 pnpm smoke:api
```

## 目录结构

- `brand/transparent-icon-pack/`：透明底图标源包（亮/暗两套 ICO、PNG、SVG logo）；`assets/hero-art/`：16 张 16:9 主图母图（漫画 / 黏土 × 8 主题）。
- `src/i18n/`：类型安全的英文 / 简体中文词典（`en.ts`、`zh-CN.ts`）。
- `src/lib/mix.ts`、`src/lib/preset-migration.ts`、`src/lib/settings-sync.ts`：统一混音快照、分享链接兼容、旧预设迁移、云端设置校验。
- `src/lib/server/`：SQLite 表结构与迁移（v1–v3）、会话、密码哈希、限流、HTTP 工具与日志。
- `src/pages/api/`：认证、混音、工具布局与设置接口；`src/pages/index.astro`（中文默认页）、`src/pages/en.astro`（英文页）、`src/pages/zh.astro`（中文别名页）为预渲染页面。
- `src/components/`：`topbar/`、`hero/`、`scenes/`、`mixer/`、`library/`、`tools/`、`player/`、`account/`、`cloud/`、`toolbar/`、`modals/` 等界面组件；`src/styles/` 为双主题 token 与基础样式。
- `tests/`：Vitest 单元测试（混音、迁移、鉴权限流、HTTP 安全、设置同步、日志、加固边界与 i18n 一致性等 13 个文件）；`docs/PROJECT.md`：完整开发与部署文档。
- `scripts/`：备份、密码重置、wheesys 数据迁移、接口冒烟测试、品牌图与响应式主图生成。

## 上游跟踪

- 基础项目：`remvze/moodist` v3.1.1，commit `11c0be2200116a3635880d600fd6953899cc51a3`（2026-09-27）
- 仅作参考的分支：`wheesys/moodist`，commit `a9c38cf529fcd8af88ee180663788cd3d089a578`（2025-11-19）；不作为跟踪分支
- Sott（原 RainZen）专属工作（品牌识别、双语界面、账号、云端混音、部署）作为基于 v3.1.1 基线的常规提交叠加；Sott 视觉识别替代了上游演示图与早期品牌素材。

### 同步上游

```bash
git remote add upstream https://github.com/remvze/moodist.git   # 仅首次
git fetch upstream
git log --oneline ..upstream/main                               # 查看上游新提交
git merge upstream/main                                         # 或对特性分支 rebase
```

上游改动涉及界面文案时通常与我们的 i18n 抽取冲突：解决时保留 `t('…')` 调用，并把新增英文键同时加入 `src/i18n/en.ts` 与 `src/i18n/zh-CN.ts`（`pnpm test` 会检查两份词典是否一致）。新增声音 ID 必须加入 `src/data/sound-ids.ts` 并同步两份词典（单测校验目录一致）。

## 致谢与许可

### 上游与来源声明

Sott（原 RainZen 听雨）是 [remvze/moodist](https://github.com/remvze/moodist) 的独立分支，基于 v3.1.1（commit `11c0be2200116a3635880d600fd6953899cc51a3`，MIT License，Copyright (c) 2023 MAZE）。中文文案与账号云端混音的**思路**参考了 [wheesys/moodist](https://github.com/wheesys/moodist)（commit `a9c38cf529fcd8af88ee180663788cd3d089a578`，同为 MIT 许可）；本仓库不包含该分支的源码文件、数据库内容或凭据，仅参考其翻译文案与数据约定并重新实现了云端功能。

双语界面实现、统一混音快照格式、认证与持久化后端、部署文件及 `scripts/` 下的脚本均为本仓库的原创贡献。

### 品牌资产

Sott（Tuned To Quiet，原 RainZen 听雨）名称、B1 组合标识、应用图标与主图插画（母图见 `assets/hero-art/`，图标源包见 `brand/transparent-icon-pack/`）由项目所有者提供，不属于上游 Moodist。品牌视觉采用 Obsidian 暗夜 / Alabaster 晨雾双主题色板：曜夜黑、暮雨蓝、天青、暖琥珀与月白。上游 Moodist 的演示图片与 Stillgrove 品牌图形已在本项目应用新视觉时移除。

### 第三方资产与许可

- `public/sounds/` 下的声音素材来自上游 Moodist 项目，适用其各自的许可协议，包括 **Pixabay Content License**（https://pixabay.com/service/license-summary/）与 **CC0 1.0 Universal**（https://creativecommons.org/publicdomain/zero/1.0/）；**MIT 许可不覆盖这些素材**。
- 前端与后端依赖按 `pnpm-lock.yaml` 所列各自许可分发。

代码采用 **MIT 许可证**，详见 [LICENSE](LICENSE)。

Sott 与 Moodist 维护者无从属关系，也未获其背书。
