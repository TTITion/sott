# 更新日志

本文件只记录 Sott（原 RainZen 听雨）自身的版本变更。上游 [remvze/moodist](https://github.com/remvze/moodist) 的历史日志已移除，请前往其仓库查看。

## 0.4.1 (2026-12-29)

### ✨ 改进与瘦身

* **移动端顶栏两行折叠**：`≤560px` 隐藏与底部播放条重复的第三行实时状态胶囊，收紧内边距（`6px 0`、`row-gap: 6px`）与标识尺寸（`36px`），并移除冗余 `≤360px` 规则；无头 Edge 实测 `320–560px` 顶栏高 **`90.6px`**（原约 `132px`，节省约 `41px`）。
* **清理未引用 i18n 词条**：移除 `src/i18n/zh-CN.ts` 与 `src/i18n/en.ts` 中 104 个无引用旧键（字典 604 → 500 项，精简 263 行），PWA 预缓存由 `1433.28 KiB` 降至 **`1412.76 KiB`**（78 项）。

### 📝 文档与工程修复

* **品牌说明补充**：中英文 `README` 融入简化版品牌与标识说明（**Sott** / *sotto voce* / **素听** / *Tuned To Quiet*、5 列垂直圆角柱对称菱形标识、双主题色板、FFT 交互与字体约定），并同步仓库公开可见性说明。
* **文档冲突修正**：更新 `docs/PROJECT.md` §4.4 为当前 B1 规范与实测顶栏高度，修正重复 `## 8.1` 编号及 §6.1 标题。
* **Husky 钩子跨平台修复**：`.husky/pre-commit` 与 `.husky/commit-msg` 改为直接调用 `node ./node_modules/lint-staged/bin/lint-staged.js` 与 `node ./node_modules/@commitlint/cli/cli.js --edit "$1"`，修复 Windows + Node 24 下 `npx` 路径拼接异常。

### ✅ 测试与验证

* `biome check .` 0 issue（247 文件）、`astro check` 0 errors / 0 warnings（11 hints）、Vitest 123/123（13 文件）、`astro build` 成功（PWA 预缓存 78 项 / 1412.76 KiB）、`smoke-api.mjs` 38/38 通过；无头 Edge 实测 `320–1280px` 零 JS 异常、零横向溢出。

## 0.4.0 (2026-12-29)

### ⚠️ 破坏性变更（Breaking Changes）

* **仓库更名与技术标识全量统一为 `sott`**：仓库由 `TTITion/RainZen` 更名为 `TTITion/sott`（私有），并将镜像名（`ghcr.io/ttition/sott`）、Docker 用户/容器/卷（`sott`、`sott-ci`、`sott-data`、`sott-logs`）、环境变量（`SOTT_DB_PATH`、`SOTT_PORT`、`SOTT_VERSION`、`SOTT_NEW_PASSWORD`、`SOTT_TRUSTED_CLIENT_IP`）、内部请求头（`x-sott-client-ip`）、Cookie（`sott_session`、`sott_locale`）、数据库与日志文件名（`sott.db`、`sott.log`、`sott-<UTC>.log`）、缓存名（`sott-audio-v1`）、本地存储键（`sott-art-style`、`sott-language`、`sott-tools-layout`、`sott-imported-presets`）、自定义事件/构建插件及品牌 SVG 文件名（`sott-logo-*.svg` / `sott_logo_*`）全部统一为 `sott`。
* **升级提示**：已有实例升级前请备份原 `rainzen.db` 并迁移/重命名为 `sott.db`，同步更新环境变量为 `SOTT_*` 与挂载卷名；既有登录 Cookie 与旧本地偏好键将失效，需重新登录/同步。

### 📝 文档同步

* 全面更新 `README.md`、`README.en.md`、`CONTRIBUTING.md`、`docs/PROJECT.md` 与 `LICENSE` 中的品牌说明、色板、图标说明、目录及部署文档。

### ✅ 测试与验证

* `src/`、`scripts/`、`tests/`、`Dockerfile`、`docker-compose*.yml`、`.env.example`、`.github/workflows/`、`astro.config.mjs`、`server.mjs`、`package.json`、`LICENSE` 中 `rainzen` 零残留。
* `biome check .` 0 error、`astro check` 0 errors / 0 warnings（11 hints）、Vitest 123/123（13 文件）、`astro build` 成功（PWA 预缓存 78 项 / 1433.08 KiB）、实时服务 `smoke-api.mjs` 38/38 通过并实测生成 `sott.db`、`sott.log` 与返回 `/brand/sott-logo-dark.svg` `200`。

## 0.3.9 (2026-12-28)

### ✨ 品牌升级与界面优化

* **全站品牌升级为 Sott（B1 组合方案）**：顶栏改为内联双主题 SVG 组合标识（图标 `48px`、`8px` 间距、`Sott` 与 `Tuned To Quiet`，`o` 高亮琥珀色），通过 Astro 内置 `fonts` 自托管打包 `Oxanium`（`500/600`）字体。页面 `<title>`、`meta`、`manifest.webmanifest`、`apple-mobile-web-app-title`、关于/登录弹窗、便签文件名、媒体会话与 `livePills` 均统一为 `Sott · Tuned To Quiet`。
* **PWA 图标默认回归暗色系列**：`public/assets/pwa/{128,192,256,512}.png` 改为暗色白芯版，`public/apple-touch-icon.png` 改为 `#080b10` 暗底；`display: standalone`、`#080b10 / #0b1017` 保持不变。
* **WCAG 对比度与无障碍改进**：深色 `--color-foreground-subtler` 提至 `#7c8ea5`，浅色主按钮文字改 `#111318`，浅色 `--color-accent`/`--color-teal` 调至 `#0369a1`、`--color-danger` 调至 `#b91c1c`、`--color-foreground-subtler` 调至 `#526071`；`Modal` 补齐 `role="dialog"`、`aria-modal="true"`、`aria-labelledby`、关闭按钮 `aria-label` 与引用计数滚动锁；扩大移动端 `Modal` 与 `PlayerDock` 触控热区；放开正文选择、补 `prefers-reduced-motion` 并仅在 `pointer: fine && width > 640px` 启用 `scrollbar-gutter: stable`。
* **状态胶囊本地化与真实采样率**：`LivePills` 接入中英 i18n，改为在客户端挂载后读取 `Howler.ctx.sampleRate`（避免 SSR 水合不一致）。

### ⚡ 性能与代码质量

* **首屏瘦身与按需加载**：`StoreConsumer` 增加幂等守卫避免重复 `rehydrate()`；`js-confetti` 改为动态导入；`SoundSearch`、菜单 5 个弹窗及 `LofiTool` 内 `react-youtube` 改为 `React.lazy` 按需加载；`MixerPanel` / `SoundLibrary` 改用 `client:visible` 延迟水合；`ChannelCard` 增加 `memo`，多处统计改 `useMemo`；`RadioTool` 增加 15 分钟电台列表缓存；移动端 `HeroAmbient` 模糊半径收窄至 `24px`。
* **稳定性修复与依赖精简**：移除 `deepmerge`、`uuid`、`workbox-window`（改用 `crypto.randomUUID()`）；为 `todo`/`note`/`settings`/`sound` 持久化 store 补齐字段白名单与范围校验；修复 `AudioEngine` 定时器清理与并发 `FADE_OUT` 竞态；抽离 `brainwave-presets.ts` 修复双耳负频与等时音爆音；睡眠定时器/倒计时改 `endAt` 防后台漂移；日志异步批量落盘；`server.mjs` 显式设置静态资源长效缓存头，Workbox 新增 Hero WebP `CacheFirst`；清理 `FormEvent` / `toThrowError` 等废弃 API hints，并将 `window.confirm` 替换为 `<Modal>` 确认弹窗。

### 🔒 安全与供应链加固

* **强制启用 CSP**：`server.mjs` 与 `middleware.ts` 将 `Content-Security-Policy` 从 Report-Only 切换为强制模式（白名单放行 `youtube-nocookie.com` / `youtube.com` 与 `all.api.radio-browser.info`）。
* **防枚举与输入加固**：`auth.ts` 对不存在用户执行同 cost dummy bcrypt 校验（SEC-006）；`http.ts` 拒绝缺失 `Origin` 但携带非同源 `Sec-Fetch-Site` 的变更请求；`settings-sync.ts` 校验普通对象原型；`server.start` 在 `secureCookies: false` 时输出提醒；迁移脚本校验 bcrypt 前缀。
* **CI 与 Docker 供应链固定**：`ci.yml` 与 `docker-publish.yml` 全部 GitHub Actions 固定为完整 commit SHA，并接入 `pnpm audit --prod --audit-level=high`（非阻断）；`Dockerfile` 固定 `node:24-alpine` 多架构 manifest digest。

### ✅ 测试与验证

* `biome check .` 0 error、`astro check` 0 errors / 0 warnings（11 hints）、Vitest 123/123（13 文件，新增 `tests/hardening.test.ts`）、`astro build` 成功（PWA 预缓存 77 项 / 1431.76 KiB）、`smoke-api.mjs` 38/38 通过；无头 Edge 实测深浅主题、中英、移动端 360px、弹窗无障碍、标签页切换与强制 CSP（0 违规、0 `pageErrors`）。

## 0.3.8 (2026-12-20)

### ✨ 新增与改进

* **移动端 Hero 全幅画报 + Ambilight 色彩外溢**：≤960px 取消圆角卡片，画报 100% 完整锐利（无 mask）全幅铺开——`≤640px` 保持 `aspect-ratio: 16/9`（390px 下 390×219.4），641–960px 高 `clamp(250px, 36vw, 340px)`，顶部不留白紧贴顶栏。`<HeroAmbient />` 仅 ≤960px 显示并作为纯色彩外溢层：`inset: -140px 0 -220px` 向上钻到毛玻璃顶栏背后、向下漫过「开始聆听」至「快捷声景」顶部，双向 `mask-image` 羽化（`transparent 0% → 55% 18% → #000 32%–58% → 35% 80% → transparent 100%`）；`.layer` 暗色 `opacity: .85; filter: blur(36px) saturate(1.35); transform: translateZ(0) scale(1.12)`、亮色 `opacity: .4; filter: blur(36px) saturate(1.15) brightness(1.12)`，`.image` `background-position: 62% 50%` 且 `≤640px` 复用 `--art-*-960` 960w 图。`.hero` 设 `overflow-x: clip; overflow-y: visible` 防横向溢出并保留纵向外溢；快捷声景 `.section` 提升为 `position: relative; z-index: 1`；`--topbar-bg` 调透（暗 `76%/62% → 55%/42%`、亮 `72%/56% → 62%/46%`，全局 token）让外溢色彩透过毛玻璃顶栏。桌面 >960px 布局与画报不变。
* **PWA 图标改用亮色版 LOGO**：`scripts/generate-brand-assets.mjs` 改为从源包亮色图生成 PWA 图标——`public/assets/pwa/192.png` ← `icon-192x192-light.png`、`512.png` ← `icon-512x512-light.png`，`128/256.png` 由 512 light 缩放出图；`public/apple-touch-icon.png` 改为 `icon-512x512-light.png` + `#f3f5f8` 浅色底 180px。manifest 图标路径不变（`/assets/pwa/{128,192,256,512}.png`），亮色版内部为深海军蓝笔画，便于浏览器/启动器在浅色底板生成对比完整的图标；浏览器 favicon 与 `public/brand/icon-512.png` 媒体封面仍为暗色白芯版，网页默认主题仍为暗色，manifest `background_color #080b10` / `theme_color #0b1017` / `display: standalone` 不变。已安装的旧 PWA 需卸载重装或等 WebAPK 刷新清单才会换新图标。

### ✅ 测试与验证

* `biome check .` 0 issue、`astro check` 0 errors / 0 warnings、Vitest 116/116（12 文件）、`astro build` 成功（PWA 预缓存 68 项 / 1386.23 KiB）、`scripts/smoke-api.mjs` 38/38 通过。
* 无头 Edge 实测移动端 320–1440（移动/桌面上下文）、明暗、中英、clay、6 个快捷场景共 25 用例 0 问题：主图 `mask=none` 且 16:9 几何正确、ambient 范围 `hero ±(-140/+220)` 与 mask/opacity/filter/scale 正确、顶栏/快捷声景/CTA 命中测试通过、CTA 切换正常、无横向溢出、>960px 桌面不变。
* PWA 图标 dev/prod 双端 HTTP 校验字节一致、像素抽样为亮色版深海军蓝内芯、favicon 仍为白色内芯；全新浏览器上下文默认 `data-theme=dark`、`theme-color=#0b1017`。

## 0.3.7 (2026-12-20)

### 🐛 修复

* **已安装 PWA 顶部黑条 / 状态栏不可读**：移除 manifest 的 `display_override: ['fullscreen', 'standalone']`，只保留 `display: 'standalone'`。Chromium 在 `fullscreen` 模式下会隐藏状态栏图标、将状态栏/导航栏与屏幕挖孔区强制涂成纯黑并忽略 `theme_color`，导致页面顶部出现一条纯黑、无图标且不随主题变色的区域。更新部署后需在手机上卸载并重装 PWA 才会生效。
* **账号入口已登录态回退为小圆点**：撤销 0.3.6 的「整体琥珀填充」样式，恢复 v0.3.5 的玻璃圆钮 + 右上角琥珀色状态圆点（7px 琥珀圆点，带页面底色描边与琥珀柔光外圈）。

### ✅ 测试与验证

* `biome check .`、`astro check` 通过；Vitest 116/116（12 文件）通过；`astro build` 成功；`scripts/smoke-api.mjs` 38/38 通过；无头 Edge 实测登录态账号按钮仅显示右上角琥珀圆点、`theme-color` 随主题切换。

## 0.3.6 (2026-12-20)

### ✨ 新增与改进

* **账号入口已登录态**：未登录保持玻璃圆钮；已登录时账号按钮整体改为琥珀色（`--color-amber` / `--color-amber-soft` / `--color-amber-border`，带柔光外圈），并移除右上角状态圆点。
* **PWA 全屏与状态栏**：manifest 增加 `display_override: ['fullscreen', 'standalone']`，Android 安装后进入全屏隐藏状态栏（iOS 保持 `standalone`）；补充 `mobile-web-app-capable`、`apple-mobile-web-app-capable`、`apple-mobile-web-app-title` 与 `apple-mobile-web-app-status-bar-style` meta，暗色使用 `black-translucent` 让顶栏背景延伸到状态栏下方、亮色通过首帧脚本与 `applyTheme()` 切为 `default`。
* **移动端 Hero 背景收束**：`HeroAmbient` 在 `≤960px` 下由 `inset: -10px 0` 改为 `inset: -10px 0 0`（不再向下溢出 Hero 10px），并在底部增加 44px 渐隐遮罩；修复模糊画作背景在「快捷声景 + 6 组预设」标题行顶部裁出硬边灰带的问题（亮色主题更明显）。

### 🐛 修复

* **首屏音频池告警**：`useSoundEffect` 改为首次调用 `play()` 时才创建 `Howl({ html5: true })`，避免 Howler 解锁池尚未填充时构造 HTML5 音频对象而输出 `HTML5 Audio pool exhausted`。
* **表单字段无障碍警告**：为全部原生 `input` / `select` / `textarea` 与搜索框补齐 `id` / `name` 属性，消除浏览器 “A form field element should have an id or name attribute”。
* **控制台 preload 告警说明**：`preload ... request credentials mode does not match` 来自 Cloudflare Rocket Loader 对 ES module 脚本的改写，已在 Cloudflare 后台关闭 Rocket Loader，代码侧不保留绕过钩子。

### ✅ 测试与验证

* `biome check .`、`astro check` 通过；Vitest 116/116（12 文件）通过；`astro build` 成功；`scripts/smoke-api.mjs` 38/38 通过。

## 0.3.5 (2026-12-20)

### ✨ 新增与改进

* **移动端状态栏与顶栏底色统一**：`theme-color` 与 manifest `theme_color` 改为顶栏上缘的实际颜色（暗色 `#0b1017`、亮色 `#fcfcfd`），首帧内联脚本在绘制前写入，主题切换或系统主题变化时由 `applyTheme()` 实时同步。安装后的 PWA 状态栏由该色渲染，与页面顶部无缝衔接；保留 `viewport-fit=cover`、`html` 主题背景与顶栏 `env(safe-area-inset-top)` 向上延伸。普通浏览器标签页的系统状态栏由浏览器/系统绘制，网页无法覆盖，只能通过 `theme-color` 让地址栏与工具栏尽量同色（平台限制）。
* **声景库移动端标题行**：`≤640px` 时「已选 N 轨」胶囊与「清空」按钮移到「自然声景库 84 / 84」同一行右侧，分类芯片与搜索框各占一行；计数数字使用 `min-width: 2ch` 等宽占位避免数量或筛选变化时抖动，窄屏收紧字号、间距与内边距（`≤340px` 隐藏清空图标），320–390px 中英文实测不换行、不溢出、不截断；英文标题精简为 `Sound Library`。
* **README 与文档整理**：`README.md` 改为简体中文并作为 GitHub 仓库默认说明，英文版迁至 `README.en.md`；`UPSTREAM.md` 与 `NOTICE.md` 合并进两份 README 后删除。修正 README 中的过期描述（场景图文联动、PWA 预缓存 68 项约 1.35 MB、声音库约 105 MB、`/api/settings`、数据库迁移 v3、目录结构等）；删除未引用的 `src/hooks/use-local-storage.ts`，`CONTRIBUTING.md` 的上游说明改为指向 `README.md#上游跟踪`；同步更新 GitHub 仓库简介、主页与主题标签。

### 🧹 仓库瘦身与历史重写

* 重写 git 历史，从全部提交中移除当前版本已不存在的 202 个历史路径及其对象（约 25 MB）：包括旧版双耳节拍 wav（`public/sounds/binaural/*.wav` 5 个，13.2 MB）、旧品牌主图与品牌规范 PDF（`brand/rainzen-hero.jpg`、`brand/rainzen-brand-guidelines.pdf`、`brand/rainzen-icon.jpg`，约 6 MB）、旧图标与旧 PWA 图标、早期演示图及旧版主图等；当前检出的树哈希保持不变，`.git` 由 128 MB 降至 108 MB（当前工作树约 109 MB），历史标签同步指向重写后的提交。
* 重写 `CHANGELOG.md`：删除上游 Moodist 历史日志，仅保留 RainZen 0.2.0 以来的版本记录并统一为中文。

### ✅ 测试与验证

* `biome check .`、`astro check` 通过；Vitest 116/116（12 文件）通过；`astro build` 成功；`scripts/smoke-api.mjs` 38/38 通过。

## 0.3.2 (2026-12-20)

### ✨ 新增与改进

* **场景图文联动与两套图案风格**：新增 16 张 16:9 主图（日系漫画，默认；3D 黏土微缩），由 `pnpm hero:art` 从 `assets/hero-art/` 导出为 `public/images/hero/<skin>/<key>-{960,1440}.webp`。Hero 图文随当前混音变化：空混音、8 个经典场景与未显式选择的默认预设使用默认主图「云舒雨落 / 静谧自成」；6 个快捷声景使用各自主图与短标题；自定义混音与已保存方案使用自定义主图「随心混响 / 自在听雨」。设置弹窗与主菜单新增「图案风格」切换，`<html data-art-style>` 首帧前写入、通过 CSS 变量换图，首帧即目标风格且只下载当前风格。
* **云端设置同步**：已登录账号同步音量、闹钟音量、主题、图案风格与语言（`GET/PUT /api/settings`，SQLite 迁移 v3 新增 `user_settings`）；未登录继续使用本地存储。登录后应用云端设置（必要时切换到对应语言路由），首次使用上传本地设置，后续修改防抖保存；登录状态下切换语言会先推送合并后的设置再跳转。
* **全端统一的 Hero 画报版式**：>960px 为全宽电影画报（主图铺满整条 Hero，左侧深色 scrim + 底部暗角，文案与播放胶囊叠在左侧与内容网格对齐；快捷声景与自定义共 14 张主图在桌面端右对齐占 80% 宽，默认主图保持全幅）；≤960px 为独立夜景画报卡片（主图铺满卡片、通用深石板蓝遮罩、CTA 在卡片下方通栏，≤640px 使用 16:9 卡片与 0.5em 第二行缩进）；全端移除 tagline，`HeroAmbient` 仅 ≤960px 显示。
* **声景库已选读数与清空按钮**：声景库工具行新增「已选 N 轨」胶囊与移植自混音台的「清空」按钮（垃圾桶图标、空态禁用、细指针悬停变红、触屏按压反馈）；清空会停止播放、取消所有选中并显示与混音台一致的提示。
* **移动端 PWA 全屏与底部播放条**：`viewport-fit=cover`、`html` 主题背景、顶栏 `env(safe-area-inset-top)` 延伸、播放条 `env(safe-area-inset-bottom)` 安全区；≤640px 播放条宽度 90% 且封顶 360px、高度压缩至约 48px。

### 🎨 界面与交互

* **统一选中态**：`--selected-bg/-border/-ring/-glow` 复用至选中卡片、条目、分类芯片与菜单项；顶栏标签、概览切换与主题切换保留玻璃胶囊并叠加 accent 文字/边框/柔光；已载入为琥珀色、播放中为 accent 脉冲，快捷声景与经典场景一致；声景库条目选中改为经典场景同款配方。
* **琥珀语义整理**：删除全部金色渐变 token，主按钮改为实心琥珀；次级保存/云端操作使用琥珀淡底；账号已登录圆点、用户名与云端徽标为琥珀色；恢复场景、自定义混音条、声景库计数、工具卡片高亮与菜单激活点改用 accent。
* **工具页**：移除「N 张卡片」计数与管理按钮移入标题行右侧；拖拽改为长按整块卡片标题行（鼠标立即拖拽、触屏 400ms、移动 8px 取消、触屏阻止滚动并振动反馈、底色渐显 + 卡片抬起 + 幽灵落点）；「恢复默认」带按压反馈、依次落入动画与提示条。

### 🐛 修复

* 混音台「清空」按钮仅在支持悬停的设备上显示红色悬停，触屏改为按压反馈，并在空混音时禁用。
* Docker 日志无颜色：新增 `LOG_COLOR=auto|always|never`，镜像与 compose 默认 `always`。

### 🚚 其他

* **可读日志格式**：默认输出 `日期 时间 [TAG] 级别 内容`（如 `[HTTP    ] INFO  GET /zh 200 · 4ms · 203.0.113.10 · Edge 159 / Windows`），警告/错误输出到 stderr；pretty 输出将 User-Agent 精简为「浏览器主版本 / 系统」，JSON 保留原始值。
* **资源清理与镜像瘦身**：删除未引用的 5 个 `public/sounds/binaural/*.wav`（13.2 MB）、旧 `brand/rainzen-hero.jpg`、`brand/rainzen-brand-guidelines.pdf` 与未引用图标副本（`favicon-64x64.png`、`brand/icon-128/192/256.png`、1024px logo PNG 等），精简 `generate-brand-assets.mjs`；`.dockerignore` 排除 `brand/ assets/ docs/ .husky/ .vscode/ audit/ worklogs/`；运行镜像只复制 `backup-db.mjs`、`migrate-wheesys-db.mjs`、`reset-password.mjs` 三个运维脚本。

## 0.3.1 (2026-12-19)

### ✨ 新增与改进

* **可读日志**：生产服务与 API 默认输出单行日志（`日期 时间 · 级别 · 事件 · 内容`），访问日志形如 `GET /zh 200 · 5ms · 203.0.113.10 · User-Agent`，认证与混音事件使用 `key=value`；仅终端着色，`LOG_FORMAT=json` 可恢复 JSON Lines。
* **日志文件轮转**：设置 `LOG_DIR` 后日志同时写入 `rainzen.log`，达到 `LOG_MAX_SIZE`（默认 10m）时重命名为 `rainzen-<UTC 时间戳>.log`，全部日志总量不超过 `LOG_MAX_TOTAL_SIZE`（默认 50m，优先删除最旧归档）；镜像与两份 compose 默认 `/app/logs` 并挂载 `rainzen-logs` 卷；目录不可写时退回标准输出并给出一次性警告。

### 🐛 修复

* **LOGO 文字锁排**：`听雨 / RAINZEN` 签名整体下移 2px，使「听雨」更贴近图形水平中线且 `RAINZEN` 仍位于图形高度内。
* **小屏显示完整品牌**：移除 `≤380px` 隐藏文字标志的规则，360px 与 320px 视口完整显示 34px LOGO 与文字锁排且不挤压右侧按钮。
* **移动端点击高亮**：根元素设置 `-webkit-tap-highlight-color: transparent`，消除移动端 Chrome/Safari 点按按钮、标签、卡片后闪现的半透明选中框。

### 🚚 其他

* CI 新增默认可读输出、`LOG_FORMAT=json` 与 `LOG_DIR` 文件日志校验；`tests/logging.test.ts` 扩至 15 项（当时共 104 项测试），覆盖 pretty 格式化、大小解析、轮转/总量上限与共享文件 sink；README、`docs/PROJECT.md`、`.env.example` 与两份 compose 补充日志变量说明。

## 0.3.0 (2026-12-19)

### ✨ 新增与改进

* **Hero 播放胶囊与点状频谱**：金色按钮与 31 柱频谱改为卡片玻璃胶囊（左侧频谱槽、固定宽度标签列、右侧圆形播放/暂停键），复用卡片、内嵌块与控件 token；空闲与播放两态胶囊及频谱槽尺寸一致，始终绘制 21 个点（中心琥珀色、两侧 accent），播放时随真实 FFT 能量在弹簧重力下跳动、暂停时回落中线，`prefers-reduced-motion` 或空闲时保持静态。标签为「开始聆听 / 正在聆听」，并附带 `pauseAria` 无障碍标签；主题切换时重新读取颜色重绘。
* **工具标签页**：顶栏第四个标签（声景库右侧），包含 9 张工具卡片——睡眠定时、倒计时、记事本、待办、呼吸引导（4-7-8 圆钮 + 逐秒倒数）、双耳节拍、等时音、Lofi 播放器与音乐电台——单一无分组三列网格（≤900px 两列、≤620px 一列）。卡片可拖拽到任意位置、可移除、可经「管理卡片」重新添加并恢复默认；游客保存在本地，登录用户通过 `GET/PUT /api/tools-layout`（新增 `tool_layouts` 表，迁移 v2）加载与保存。
* **统一操作语言**：工具页的开始/停止/添加/继续按钮、电台播放键、Hero 圆键、滑块与复选框统一为玻璃 + sky accent 体系（工具内无金色），运行态为实心 accent；弹窗中性按钮、关闭键、账号输入聚焦环与错误提示统一为圆角玻璃；统一工具中英文名称（呼吸引导 / Breathing Guide）。
* **主菜单精简为三组**：语言 + 主题；预设 / 随机 / 分享；设置 / 快捷键 / 关于。新增关于弹窗（版本、声音数量、许可与仓库链接）；快捷键可直接跳转并高亮对应工具卡片。
* **概览「我的预设」**：快捷声景旁新增「快捷声景 / 我的预设」切换；游客看到本机方案，登录用户还可查看云端方案（加载、删除、计数与登录提示）。混音台与混音信息条各有一个「保存方案」按钮。
* **文案与图标**：页面标题与媒体会话统一为 `RainZen 听雨 · 静谧自成`、歌手 `RainZen`；移除旧月牙水滴图标系列，启用完整透明图标包（亮/暗 favicon、ICO、PNG、SVG logo、随主题切换的顶栏 logo、PWA 图标、Apple Touch 与关于页署名）。
* **玻璃与主题**：重做亮色 Alabaster token（冷暖渐变半透明底与可见玻璃边缘）并微调 Obsidian；旧式弹窗/工具盒卡片统一为圆角玻璃块；移除页内卡片 `backdrop-filter`，仅保留悬浮层（顶栏、播放条、菜单、弹窗、浮层）模糊。
* **性能**：react-icons 改为虚拟可摇树 ESM 模块（首屏 JS 24.0 MB raw / 6.5 MB gzip → 0.64 MB raw / 0.22 MB gzip）；PWA 预缓存由 142 MB 降至 1.55 MB（73 项，v0.3.2 清理后为 68 项 / 1.35 MB）并启用 `/sounds/**` 运行时缓存；声部仅为已选声音挂载并在取消选中时卸载解码缓存；移除固定背景、页内卡片模糊、画布 `shadowBlur` 与逐帧布局读取；Hero 频谱仅在播放或回落时运行 rAF；隐藏标签页 `client:idle` 延迟加载。
* **布局修复**：统一 z-index 阶梯，菜单/弹窗始终位于顶栏与播放条之上；修复移动端弹窗适配、声轨分类芯片被压缩错位；底部播放条收窄为 520px；顶栏实时胶囊基线对齐，未播放时 dB 读数直接渲染纯文本 `−∞`；混音台声轨 rack 改为全宽 3 列网格（≤1120px 两列、≤640px 一列）。
* **顶栏收紧与固定标签图标**：浏览器标签图标（ICO/PNG/SVG）固定使用暗色主题版本（白芯），不再随 `prefers-color-scheme` 切换，`public/` 不再保留浅色 favicon；顶栏 LOGO 仍随应用主题切换。品牌锁排收紧（34px logo、7px 间距、左对齐「听雨 / RAINZEN」），标签胶囊与实时/方案胶囊整体缩小（桌面顶栏约 57px，390px 约 132px），≤1120px 隐藏次要的 `48 kHz` 读数以保证四个标签在 961–1200px 宽度下完整可见。

### 🔒 安全

* **反向代理信任改为显式开启**：`TRUST_PROXY` 默认 `false`（配置、`server.mjs`、`.env.example`、compose 同步）；直接暴露时忽略所有转发头，开启后仅采信代理追加的 `X-Forwarded-For` 最后一跳（回退 `X-Real-IP`）用于限流与日志，防止伪造 IP 绕过登录/注册限流；同源校验优先 `SITE_URL`，仅在 `TRUST_PROXY=true` 时读取 `X-Forwarded-Host` / `X-Forwarded-Proto`。
* **限制 JSON 请求体**：请求体改为流式读取并硬限制 64 KB，缺少 `Content-Length` 的分块上传在超限时立即取消并返回 `413 PAYLOAD_TOO_LARGE`，不再在内存中无限缓冲。
* **登录限流原子预占**：每次登录尝试在 bcrypt 校验前同步预占配额，关闭并发突发超限窗口；登录成功后释放本次 IP 预占并清空用户名失败窗口。
* **安全响应头**：所有响应输出 `Permissions-Policy: camera=(), microphone=(), geolocation=()`；HTTPS 部署输出 `Strict-Transport-Security: max-age=15552000`（直连 TLS、`SITE_URL=https://…`、`COOKIE_SECURE=true` 或可信代理传入 `X-Forwarded-Proto: https`）。`server.mjs` 补齐预渲染 HTML 与静态资源的安全头。

### 🐛 修复

* **反向代理下的登出与删除**：关闭 Astro 内置同源检查（`security.checkOrigin: false`），由应用层 `assertSameOrigin()` 覆盖所有写接口，修复 HTTPS 反向代理下 `POST /api/auth/logout`、`DELETE /api/mixes/:id` 等无请求体同源请求被误判 403 的问题。
* **旧数据库迁移**：`scripts/migrate-wheesys-db.mjs` 在创建新库结构后写入 `PRAGMA user_version = 1`（不动更高版本数据库），使应用首次启动执行 v2（`tool_layouts`）而非重复执行 v1 失败。

### 🗑️ 移除

* 混音台侧栏小组件全部形式（双槽 `WidgetRail`、组件选择器及呼吸/记事本/定时/待办组件与对应 store、图标、文案、样式）——所有工具统一收归「工具」标签页，混音台只保留声轨。
* 「工具」页的分类/分组（`tools.categories` 文案、卡片眉标、按分类限制的键盘排序）。
* 心流计时（Flowmodoro）全部形式（菜单项、弹窗工具盒、侧栏组件、store、文案与样式）。
* 旧月牙水滴图标资源（`brand/rainzen-icon.jpg`、旧 `public/brand/icon-*.png`、旧 favicon/logo 素材、旧 PWA 图标尺寸）。

## 0.2.0 (2026-12-18)

### ✨ 新增与改进

* **v0.2.0 全面界面重设计**：顶部标签导航（概览 / 混音台 / 声景库）；双主题磨砂玻璃体系覆盖顶栏、卡片、弹窗、菜单与播放条。
* **Hero 与氛围**：无边际主图搭配取自主图色彩的氛围光晕；新标题文案「云舒雨落 / 静谧自成」，实色石板蓝、原创展示字体，无印章与渐变文字。
* **Hero 主 CTA**：金色 CTA 内嵌 31 柱实时 FFT 频谱胶囊，兼作播放/暂停；55–6500 Hz 对数频段并做高频补偿，使柱条铺满整个宽度。
* **顶栏实时胶囊**：播放状态 / 48 kHz / dB 与方案名 / 层数取代旧状态胶囊与 Hero HUD；数字使用天空 accent；窄屏自动换到第二行。
* **混音台重做**：8 个经典场景、动态声轨架（开关、音量、移除、按音量排序）、84 声轨面板、自定义场景识别与恢复、6 个多元素预设 SC-01…SC-06。
* **侧栏小组件**：可拖拽/替换的混音台侧栏小组件（呼吸、睡眠定时、心流计时、记事本、待办），支持键盘重排、重置图标与双槽布局持久化。
* **场景图文联动基础**：`scene-images.ts` 与 `scene-content.ts` 注册表配合 `useSceneContent`，支持 Hero 舞台交叉淡入、氛围光晕、标题/简介与 alt 文本；默认回退到阳台场景。
* **细节**：暗色 Obsidian 主题金色按钮、独立暗色播放条玻璃 token、播放三角在圆形按钮中的视觉居中；静音切换并记忆上次音量。

### 🐛 修复

* 清空混音按钮改为不可变更新，并在没有可听声音时暂停播放；派生 `useIsPlaying` / `useAudibleCount` 统一所有播放指示器。
* 移除重复的番茄钟工具（与倒计时完全相同）；心流计时保留专注/休息换算并作为小组件提供。
* `brand:assets` 改为从无文字的 `assets/hero-rainzen-master.webp` 生成 hero/og/banner，不再使用旧版带文字主图。

### ♻️ 重构

* 移除 59 个未被引用的旧 Moodist 界面文件（旧应用外壳、按钮、分类、声音、工具栏、回到顶部、初始混音、语言切换、关于/页脚/来源等）及其孤立的辅助函数与 hook。
* 移除未使用的 `react-wrap-balancer` 依赖。
* Hero 重构为 React 岛屿 + CSS Modules（intro、ambient、stage、actions、meter）。

### 📝 文档

* 新增 `docs/PROJECT.md`，记录架构、设计 token、场景图文接入指南、API/部署说明与路线图。
* 更新 README 以适配 v0.2.0。
