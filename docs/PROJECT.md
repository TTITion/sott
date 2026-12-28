# Sott 项目文档（v0.4.0）

> 面向后续开发会话的完整技术交接文档。更新于 2026-12-29。

## 1. 项目定位与现状

- **产品**：Sott（*Tuned To Quiet*，原 RainZen 听雨）— 自托管自然声景混音 / 助眠 / 专注 Web 应用，基于 [remvze/moodist](https://github.com/remvze/moodist) 独立分支。
- **仓库**：https://github.com/TTITion/sott （私有，默认分支 `main`；全部技术标识已统一为 `sott` / `SOTT_*`）
- **当前版本**：`0.4.0`（tag `v0.4.0`；上一发布版 `v0.3.9`）
- **统一文案**：网站标题、PWA 名称与媒体会话标题均为 `Sott · Tuned To Quiet`，媒体歌手 `Sott`；界面主标题「云舒雨落 / 静谧自成」；顶栏 B1 标识 `Sott` / `Tuned To Quiet`（`Oxanium` 字体）。
- **默认语言**：中文 `/`（别名 `/zh`），英文 `/en`；`/` 会按浏览器语言在未显式选择语言时跳到 `/en`。
- **本地开发**：`pnpm dev` 默认 4321；本工作区用 `astro dev --host 127.0.0.1 --port 4343`。
- **当前验证**：biome 0 error、`astro check` 0 errors / 0 warnings（11 hints）、vitest 123/123（13 文件）、`astro build` 成功；PWA 预缓存 78 项约 1.40 MB（1433.28 KiB）；`smoke-api` 38/38（覆盖 `/`、`/en`、`/zh`）；无头 Edge 实测强制 CSP 0 违规、0 `pageErrors`；`dist` 约 108 MB（其中 `public/sounds` 约 104 MB）。git 历史已于 v0.3.5 重写瘦身：`.git` 128 MB → 108 MB。

## 2. 技术栈

| 层 | 技术 |
|---|---|
| 框架 | Astro 7（`output: 'server'`, `@astrojs/node` standalone）+ React 19 Islands |
| 样式 | 原生 CSS + CSS Modules（PostCSS nesting）、双主题 token；构建钩子为产物补 `-webkit-backdrop-filter` |
| 状态 | Zustand 4（`persist` + localStorage，`skipHydration`，由 `StoreConsumer` 统一 rehydrate） |
| 音频 | Howler.js 2 + Web Audio `AnalyserNode`（挂到 Howler `masterGain`） |
| 图标/动效 | react-icons（经 `astro.config.mjs` 的 `sott-react-icons-esm` 虚拟 ESM 模块按需打包）、motion、Radix DropdownMenu/Select/Slider/Checkbox、cmdk |
| 字体 | Astro 内置 `fonts`：Inter / Inter Tight / JetBrains Mono / Oxanium（品牌字标 `500/600`）；中文系统字体栈 |
| 后端 | Astro API Routes + better-sqlite3 + bcryptjs，独立 `server.mjs` 启动器 |
| PWA | `@vite-pwa/astro`（generateSW，precache 只含应用壳，`/sounds/**` 运行时 CacheFirst） |
| 测试/规范 | Vitest 5（123 项 / 13 文件）、Biome 2、`@astrojs/check`、GitHub Actions CI（固定 SHA + `pnpm audit`） |
| 部署 | 单容器多阶段 Dockerfile（amd64 + arm64），数据卷 `/app/data`（SQLite，migration v1–v3） |

## 3. 目录结构（`src/` 重点）

```
pages/
  index.astro / en.astro / zh.astro
  api/auth/{register,login,logout,me}.ts
  api/mixes/index.ts, [id].ts
  api/tools-layout.ts            GET/PUT 用户工具卡片布局
  api/health.ts
layouts/layout.astro             图标（固定暗色主题 favicon/ICO/PNG/SVG，不随主题切换）、SEO、主题/语言脚本、PWA
components/
  home.astro                     顶部 4 标签页 + 4 个 view-panel + PlayerDock
  topbar/                        topbar.astro（4 标签、主题感知透明 logo）、topbar-actions、live-pills、theme-toggle
  hero/                          hero-intro / hero-ambient / hero-stage / hero-actions（卡片玻璃播放胶囊） / hero-meter（21 点滴落频谱）
  scenes/quick-scenes.tsx        概览「快捷声景 / 我的预设」切换 + 6 预设卡 + 本机/云端方案卡片
  mixer/
    mixer-panel.tsx              工具栏（添加声轨 / 保存方案 / 清空）、经典场景、混音信息条（保存方案 + 恢复场景）、全宽 3 列声轨 rack（无侧栏）
    track-palette.tsx            添加声轨弹窗（84 声搜索+分类）
  library/sound-library.tsx      声景库（点击选中/取消选中并切换提示）
  player/                        player-dock（520px 胶囊）、audio-engine（仅选中声轨挂载声部，取消选中卸载解码缓存）
  tools/
    tools-panel.tsx              第 4 标签「工具」：单一 3 列网格（无分组）、任意卡片拖拽（触屏加大手柄 + 拖到边缘自动滚动；无方向键排序）、管理面板增删、云端同步
    tool-meta.tsx                9 个工具的名称/图标/描述元数据
    tool-bodies/*                9 个工具卡片内容（sleep-timer/countdown/notepad/todo/breathing/binaural/isochronic/lofi/radio）
    tools.module.css             卡片 + 工具主体统一样式
  toolbar/menu/                  主菜单（三组）与弹窗：presets / share / settings / shortcuts / about
  modals/                        about / presets / settings / share-link / shared / shortcuts
  account/, cloud/, sound-search/, modal/, slider/, checkbox/, portal/, snackbar/, reload/, store-consumer/
contexts/                        locale.tsx / snackbar.tsx
stores/                          sound / settings / preset / cloud-mixes / auth / sleep-timer /
                                 note / todo / breathing / loading / api / tool-layout
lib/
  tools.ts                       ToolId（9 个）、默认布局、sanitizeToolLayout（前后端共用）
  scenes.ts                      6 预设 + 8 经典场景 + ALL_SOUNDS / SOUND_BY_ID 等
  scene-images.ts / scene-content.ts  场景图文注册表（当前为空，回退默认）
  mix.ts / mix-identity.ts       混音快照、方案识别、HUD 名称截断
  audio-analyser.ts              Howler masterGain AnalyserNode
  tabs.ts                        overview | mixer | library | tools
  theme.ts / modal.ts / motion.ts / event.ts / site.ts（SITE_NAME `Sott`、APP_VERSION `0.4.0`、REPO_URL 默认项目仓库）
  server/                        auth/config/db（migration v1–v3: users/sessions/mixes/auth_attempts/tool_layouts/user_settings）/http/logger/logging/mixes/session
hooks/                           use-is-playing、use-mix-identity、use-scene-content、use-sound（卸载时 unload）、use-sound-effect 等
i18n/                            zh-CN.ts / en.ts（键集合保持一致，由测试校验）
styles/                          global.css → variables（color/typography）+ base（含 --z-* 层级 token）
data/                            84 声音 8 分类（图标改从 `react-icons/<pack>` 入口导入）
```

## 4. 界面与设计系统

### 4.1 双主题 token
- **暗色 Obsidian**：`--rz-night #080b10`、`--rz-dusk #0f151e`、`--rz-gold #f5b041`、`--rz-accent #38bdf8`、`--rz-moon #f1f5f9`、`--color-foreground-subtler #7c8ea5`。
- **亮色 Alabaster**：背景 `#f3f5f8`、天青文本/交互 `#0369a1`（品牌图标 `#0284c7`）、琥珀 `#d97706`、主按钮文字 `#111318`（WCAG AA 达标）、次要文本 `#526071`、危险色 `#b91c1c`。
- 品牌变量：`--brand-cyan`、`--brand-core`、`--brand-amber` 与 `--font-brand`（`Oxanium`）。
- 主题存 `localStorage['moodist-theme']`（`dark|light|system`）。

### 4.2 玻璃与层级 token
- `--surface-glass / -hover`：页内卡片轻量玻璃（径向冷色高光 + 斜向白/暖渐变 + 半透明底；亮色降低白度使底层网格可见）。**页内卡片不再使用 `backdrop-filter`**，只保留半透明渐变 + 高光 + 阴影。
- `--glass-control-bg / -hover / -shadow`：胶囊与控件玻璃；`--glass-tile-bg / -shadow`：内嵌小块（表单行、计时面板、场景小卡、关于信息行）。
- `--popup-glass-bg / border / highlight / shadow / blur`：弹窗、菜单、下拉、picker、移动端控制台；`--dock-glass-*`：底部播放条。
- `backdrop-filter` 仅用于悬浮层：topbar、dock、menu、modal、track-palette、sound-search、snackbar、工具弹层、dev ghoster。**Hero 播放胶囊不再使用独立 token 或 blur**，直接复用卡片玻璃语言：壳 `--surface-glass / -hover` + `--color-border` / `--color-accent-border` + `--shadow-card / -hover`，频谱槽 `--glass-tile-bg` + `--glass-tile-shadow`，圆形播放键 `--glass-control-bg`（空闲）→ `--color-accent-soft` + `--color-accent-border` + `--color-accent`（播放态，带柔和 accent 光晕）。频谱点颜色直接读取 `--color-accent` 与 `--color-amber`，切换主题时重绘。
- **交互色与琥珀语义**（2026-12-20 定稿）：卡片内主操作（工具开始/继续/添加、混音台添加声轨、恢复场景、电台播放键、Hero 播放键、滑块、复选框）统一为 `--color-accent`（accent-soft 底 + accent 边/字，悬停或运行态实心 accent）。琥珀 `--color-amber` 用于账号/登录/云端/保存语义：顶栏账号入口已登录圆点、账号弹窗已登录用户名与退出按钮、账号/云端/通用 Modal 主按钮（实心琥珀，原金色渐变 `--gold-button-*` 已删除）、云端方案徽标、本机预设徽标、混音台「保存方案」、混音信息条「保存方案」、云端导入按钮、底部 dock 播放键（实心琥珀）。琥珀分两级：实心 `--color-amber`（主按钮）与淡底 `--color-amber-soft` + `--color-amber-border`（次级保存/徽标/退出登录）；保留项：Hero 频谱中心点、呼吸引导屏息圆环、静音图标、文本选区。已载入（当前）状态 = 琥珀，播放中 = accent 脉冲（快捷声景与经典场景一致）。
- **统一选中态**：`--selected-bg / --selected-border / --selected-ring / --selected-glow`（accent-soft 底 + accent 边 + 1px accent 外圈 + 柔光）。卡片/条目/分类 chip/菜单项/工具管理 chip 选中均用此配方；顶栏 4 标签、概览「快捷声景/我的预设」分段开关、主题切换保留玻璃胶囊 `--glass-pill-active-*` 底，叠加 accent 文字、accent 边框与 accent 柔光。声景库声音条目选中与混音台经典场景一致。
- **z-index 阶梯**（`src/styles/base/base.css`）：`--z-topbar 40`、`--z-dock 45`、`--z-popover 60`、`--z-modal 70`、`--z-modal-content 71`、`--z-dialog 80`、`--z-dialog-content 81`、`--z-ghost 90`、`--z-toast 100`、`--z-tooltip 110`。菜单/弹窗永远在顶栏与播放条之上。
- **移动端点击无高亮方框**（`src/styles/base/base.css`）：`html` 设置 `-webkit-tap-highlight-color: transparent`（继承到所有可点击元素），焦点轮廓只在 `:focus-visible`（键盘导航）时出现；触屏点按按钮、标签、卡片、图标按钮均不再闪现浏览器默认的半透明选中块。
- 金色主按钮 `--gold-button-*`：暗色 `#d7a24b/#be8a3d/#9e722c`，亮色 `#ee8a12/#d97706/#c56a05`；主按钮实色渐变 + 顶部柔光。

### 4.3 品牌与图标
- 源文件：`brand/transparent-icon-pack/`（17 个文件：favicon 16/32/48/64、`favicon.ico` / `favicon-light.ico`、icon 128/192/256/512（含 light）、`sott_logo_dark/light.svg` 与 1024 PNG）。
- 发布路径（v0.3.9 起全暗色默认）：`public/favicon.ico`、`public/favicon-{16,32,48}.png`、`public/brand/icon-512.png`（媒体封面）、`public/assets/pwa/{128,192,256,512}.png`（192/512 取自源包暗色 `icon-192x192.png` / `icon-512x512.png`，128/256 由 512 暗色母图缩放出图）以及 `public/apple-touch-icon.png`（`#080b10` 暗底 180px，暗色 logo）均为**暗色主题版本**（内部白色笔画）。`pnpm brand:assets` 负责同步与重生成。
- **PWA 图标默认暗色系列**：manifest `name: "Sott · Tuned To Quiet"`、`short_name: "Sott"`、`background_color #080b10`、`theme_color #0b1017`、`display: standalone`，图标路径不变（`/assets/pwa/{128,192,256,512}.png`）。
- **浏览器标签图标固定**：`layout.astro` 只输出一组暗色主题图标链接（`/favicon.ico`、`favicon-32x32.png`、`favicon-16x16.png`、`favicon-48x48.png`、`/brand/sott-logo-dark.svg`），不随系统/应用主题切换。
- **顶栏 B1 组合标识（v0.3.9 启用）**：`topbar.astro` 使用内联 `<svg>` 绑定 `--brand-cyan` / `--brand-core` / `--brand-amber` 随主题即时变色（无额外请求、无闪烁）；桌面端 `48px` 图标 + **`8px` 间距** + 居中双行 `Oxanium` 字标（`Sott` `25.5px/600`，`o` 琥珀色；`Tuned To Quiet` `9.5px/500`，`margin-top: 4.5px`），`≤640px` 缩放至 `40px`、`≤360px` 缩放至 `36px`。

### 4.4 版式与断点
- 顶栏 4 标签（概览 / 混音台 / 声景库 / 工具）。桌面：品牌锁排 34px logo + 3px 间距 + 34px 高双行签名（`.brand-text` 为 flex 列 `justify-content: center; gap: 1.5px; width: max-content; height: 34px; transform: translateY(2px)`，签名整体较 logo 中线再下移 2px，让「听雨」更贴近图形水平中心、RAINZEN 底边仍落在图形高度内：听雨 14px / 行高 1、RAINZEN 7px / 行高 1 / 字距 0.04em / 颜色 `--color-foreground-subtler` / `margin-left: -0.16em` 使英文与听雨水平居中对齐（听雨位置不动，仅英文左移 1.12px）；`≤640px` 听雨 13px、RAINZEN 6.5px；品牌按钮宽 67.3px / ≤640px 65.1px，原先 `≤380px` 隐藏文字的规则已移除，360/320 宽仍显示完整「LOGO + 听雨/RAINZEN」（360 宽品牌 65.1px，距右侧按钮组 108.9px；320 宽余量 72.9px）），导航胶囊内边距 3px、标签 5px 12px（高约 36px），实时/方案胶囊高 32px（padding 0 10px、字号 10.5px），顶栏整体高约 57px；`≤1120px` 隐藏 `48 kHz` 次要读数以保证 4 个标签不被挤压，`≤960px` 实时胶囊独立成行，`≤560px` 三行（390px 实测顶栏约 132px）。
- 弹窗 ≤640px 收窄内边距（`modal.module.css`）；快捷声景/声景库卡片网格：桌面 3 列、≤960px 2 列、≤620px 1 列；工具页卡片网格：桌面 3 列、≤900px 2 列、≤620px 1 列；混音台声轨 rack：桌面 3 列、≤1120px 2 列、≤640px 1 列。
- **声景库标题与工具行（2026-12-20 修订）**：`.top` 用一个 CSS Grid + `.head/.controls { display: contents }` 重排——桌面端标题/副标题占上两行，第三行为「分类 chip（左）/ 已选 N 轨胶囊 + 清空按钮（中）/ 搜索框（右）」；≤640px 网格改为 `title selection / subtitle / cats / search`，把「已选 N 轨」胶囊（`library.selectedCount`，accent-soft 底 + accent 边/字，`useAudibleCount()`）与移植自混音台的「清空」按钮（`.clearBtn`，`data-library-clear`，空态禁用、细指针 hover 红、触屏 `:active` 红；`unselectAll()` + `mixer.toastClear`）移到「自然声景库 84 / 84」标题同一行右侧，分类与搜索各占整行。计数改为 `.count`（inline-flex、`gap: .16em–.2em`，各数字 `min-width: 2ch` 等宽占位，避免 5→10 或筛选时抖动），标题文字 `.titleText` 以省略号兜底但不换行、不压住按钮；≤640px 标题/计数 15px、≤380px 14.5px/14px 并收紧胶囊内边距与间距（≤340px 隐藏清空图标），320–390px 中文/英文实测不换行、不溢出、无截断（英文标题精简为 `Sound Library`）。
- Hero 播放胶囊：桌面 `min(416px, 100%) × 62px`（`minmax(0,1fr) 112px 46px`，标签列固定 112px）；≤440px 高 56px / 标签列 92px / 播放键 42px / 标签 12.5px；≤380px 标签列 88px / 标签 12px。固定标签列让空闲与播放两态的胶囊、频谱槽、21 点布局完全一致（桌面槽 212px / 画布 184px；390 宽槽 167.5px；360 宽槽 147.5px）。
- 底部播放条：桌面 `width: min(520px, calc(100% - 28px))`；`≤640px` 对齐页面 90% 框架并封顶 `360px`（360 宽 = 324px），高度压缩为 32px 圆键 + 7px 内边距（约 48px）；底部位置 `max(16px/10px, env(safe-area-inset-bottom))`。
- **移动端状态栏融合与全屏兼容（2026-12-20 修订）**：`viewport` 含 `viewport-fit=cover`；`html` 背景 `var(--color-background)`，顶栏 `padding-top: env(safe-area-inset-top)` 使顶栏背景延伸到状态栏区域、`scroll-padding-top` 计入安全区。`theme-color`（`layout.astro` 首帧前内联脚本 + `lib/theme.ts` 的 `THEME_COLORS`）与 manifest `theme_color`（`astro.config.mjs`）统一设为顶栏上缘实际颜色：暗色 `#0b1017`、亮色 `#fcfcfd`，主题切换/系统主题变化时同步更新。安装后的 PWA 由该色渲染状态栏（Android WebAPK 读取 manifest/meta；iOS 15+ 主屏幕 App 默认状态栏样式实测读取 `theme-color` meta），与顶栏无缝衔接；普通浏览器标签页的系统状态栏属于浏览器/系统 UI，网页无法绘制或强制合并（只能通过 `theme-color` 影响地址栏/工具栏与顶栏同色，Chrome 135+ Android 边到边也仅延伸到手势导航栏），属于平台限制。已知限制：部分 Android WebAPK 版本在亮色主题下可能保留 manifest 的暗色 `theme_color` 直至系统刷新清单。**2026-12-20 补丁（已回退 fullscreen）**：`layout.astro` 增加 `mobile-web-app-capable` / `apple-mobile-web-app-capable` / `apple-mobile-web-app-title` / `apple-mobile-web-app-status-bar-style`（暗色 `black-translucent` 让深色顶栏延伸到状态栏下、亮色首帧脚本与 `applyTheme()` 切为 `default` 保证深色图标可读）。manifest **只保留 `display: 'standalone'`，不要再加 `display_override: ['fullscreen', ...]`**：v0.3.6 曾加入 `display_override: ['fullscreen', 'standalone']`，Chromium 会因此以沉浸式 fullscreen 启动已安装 PWA——隐藏状态栏图标、把状态栏/导航栏与屏幕挖孔（cutout）区强制涂成纯黑，并在 fullscreen 下忽略 `theme_color`（Chromium 在 `display: fullscreen` 时明确丢弃 manifest 品牌色），手机上表现为顶部一条纯黑、无图标、亮色主题也不变色的区域。安卓 Chrome/Edge 安装的 PWA 会缓存安装时的 manifest，修改后需卸载重装（或等 WebAPK 后台刷新清单）；`src/lib/theme.ts` 的动态 `theme-color` 逻辑无需改动。
- **Hero 画报版式（2026-12-20 修订，全端统一）**：**桌面（>960px）为全宽电影画报**——`.hero` 深色底（`--hero-card-bg`，亮色锁深石板蓝 `#16202e`）、`min-height: clamp(440px, 42vw, 540px)`、`padding: 48px 0 56px`、`margin-bottom: 22px`、`overflow: hidden`；`.art` 绝对定位 `inset: 0` 铺满整个 `.hero`（`.inner` 桌面不定位，让 `.art` 以 `.hero` 为包含块），`.copy` 叠在其上（`position: relative; z-index: 2; max-width: min(520px, 52%)`）与下方 90%/1180px 容器左对齐；`.art::after` 左侧 scrim（`--hero-card-scrim` 0% 100% → 28% 90% → 48% 52% → 68% 12% → 82% 透明）+ 底部暗角（`--hero-card-scrim` 72% → 18% 透明）；`hero-stage` 去掉四边羽化 `--edge-mask`，`.layer` 全幅 `background-position: 72% 75%`（宽屏保留右半主体与水滴/叶片）、亮色主题 `filter: brightness(1.06) contrast(0.96)`；**6 个快捷声景 + 自定义混音（两套风格共 14 张）桌面端 `.layer` 改为 `left: 20%; width: 80%`（右对齐占 80% 宽，主体约缩小 20%，左侧 20% 为石板底色并与 scrim 融合；`.layer` 带 `data-art-key`，默认主图保持全幅）**；标题/描述统一 `--hero-card-title` / `--hero-card-desc` + 固定暗色投影；`HeroAmbient` 仅 ≤960px 显示（桌面 `display: none`）；标题原 `--hero-title-color` / `--hero-title-shadow` token 已删。
- **移动端 Hero 全幅画报 + Ambilight 色彩外溢（≤960px，v0.3.8 修订）**：不再使用圆角卡片，改为与桌面一致的全幅画报——`.copy { display: contents }` 让 intro / actions 成为 `.inner` 网格项，`.art` 与 `.intro` 同占第 1 行叠放；`.hero` 在 ≤960 为 `padding: 0 0 20px`（≤640 为 `0 0 14px`，顶部紧贴顶栏）、`overflow-x: clip; overflow-y: visible`（基础 `overflow: hidden` 会裁掉氛围层纵向延伸，必须显式 `overflow-y: visible`）。**主图 100% 完整锐利（无 mask）**：`.art` 全幅出血 `width: 100vw; max-width: none; margin-inline: calc(50% - 50vw)`、无边框/圆角/阴影；`≤640px` `aspect-ratio: 16/9`（整张 16:9 图完整呈现，390px 下 390×219.4），641–960px 高 `clamp(250px, 36vw, 340px)`；底色/遮罩/文字用 `--hero-card-*` token（暗色 `#080b10`，亮色锁深石板蓝 `#16202e` + 浅色文字 `--hero-card-title #e8eef7`），`.art::after` 深色 scrim（0% 100% → 24% 86% → 46% 46% → 64% 10% → 76% 透明）+ 底部暗角；标题 `≤640px` 为 `clamp(1.55rem, 7vw, 1.85rem)`、第二行缩进 0.5em；`HeroActions` 在 `.inner` 第 2 行（`≤640px` 100%，641–960px `min(100%,460px)`，与画报间距 14px）。**`<HeroAmbient />` 作为纯色彩外溢层**（桌面隐藏，≤960px `display: block; z-index: 0`，位于顶栏 z40 与 `.inner` z1 之下；快捷声景 `.section` 设 `position: relative; z-index: 1` 压在光晕之上）：`inset: -140px 0 -220px` 向上钻入毛玻璃顶栏、向下漫过 CTA 到快捷声景顶部；`.ambient` 双向羽化 `-webkit-mask-image/mask-image: linear-gradient(to bottom, transparent 0%, rgb(0 0 0 / 55%) 18%, #000 32%, #000 58%, rgb(0 0 0 / 35%) 80%, transparent 100%)`；`.layer` 暗色 `opacity: .85; filter: blur(36px) saturate(1.35); transform: translateZ(0) scale(1.12)`，亮色 `opacity: .4; filter: blur(36px) saturate(1.15) brightness(1.12)`，旧径向遮罩移除；`.image` `background-position: 62% 50%; background-size: cover`，`≤640px` 改用 `--art-*-960` 复用主图已加载的 960w 图。顶栏 `--topbar-bg` 调透（暗 `55%→42%`、亮 `62%→46%`，全局 token）让色彩透出毛玻璃；桌面 >960px 无 mask、无 ambient，布局不变。已删除 `hero.tagline` 与 `.tagline` 元素。

## 5. 核心数据流

### 5.1 混音与播放
- `stores/sound.ts`：84 条 `{isSelected, volume, isFavorite, isOscillating}`、`isPlaying`、`locked`；初始选择 SC-01（5 层、未播放）。`unselectAll/applyMix/select/setVolume` 等不可变更新并保证无可用声音时停播。
- `player/audio-engine.tsx`：以 `selectedKey` 字符串 selector 只渲染**已选中**的 `EngineVoice`；每个声部用 `useSound`（`preload:false`），首次播放才加载；`useSound` 卸载时 `stop()` + `unload()` 释放解码 PCM。全局音量变化只重渲染已选声部（5–10 个）。
- 混音台：`mixer-panel.tsx` 动态 rack（全宽 3 列网格，无侧栏工具卡片；所有工具统一在「工具」标签页）、保存方案按钮（`OPEN_PRESETS`）、经典场景、恢复场景。
- 声音库：点击条目切换选中 — 未选中则设最低音量 0.55、选中并播放；已选中则 `unselect` 并提示“已移出”。

### 5.2 Hero 播放胶囊与实时频谱
- `hero/hero-actions.tsx`：卡片玻璃胶囊（`--surface-glass` / `--color-border` / `--shadow-card`，悬停上浮 2px + accent 边框，无 blur）内三段式布局：左侧频谱槽、中间固定 112px 标签列（`hero.cta`「开始聆听」/ `hero.ctaPlaying`「正在聆听」，无障碍标签 `hero.pauseAria`「暂停聆听」）、右侧 46px 圆形播放键。播放态胶囊切 accent 边框 + accent 柔光，播放键空闲为玻璃控件（foreground 图标）→ 悬停/播放为 accent 字 + accent-soft 底 + accent 边框 + 柔光；`prefers-reduced-motion` 关闭位移与过渡。
- `lib/audio-analyser.ts` + `hero/hero-meter.tsx`：**空闲与播放都绘制 21 个圆点**（正中一颗琥珀色且略大，其余为 `--color-accent`），圆点半径在槽宽不足 129.7px 时按比例缩小、间距按实测宽度铺满，两态布局完全一致。播放时读取 Howler masterGain 的 `AnalyserNode`（512 FFT），按距中心的距离映射频段（bin 1–35）与包络，频段上升或随机触发时给圆点一个脉冲，圆点在弹簧重力（`S=0.115, D=0.88`，位移上限 10.5px）下弹起并回到中线，暂停时缓动归零。空闲/暂停时只画静态一行点，rAF 仅在播放或回落途中运行；离屏自动停帧，尺寸由 ResizeObserver 写入画布，DPR 上限 2，不使用 `shadowBlur`；`themechange` 时重新读取主色重绘；`prefers-reduced-motion` 下不跳动。

### 5.3 场景图文联动与两套图案风格（2026-12-20 实现）
- **素材**：16 张 2688×1512 母图（2 风格 × 8 主题）在 `assets/hero-art/{manga,clay}-<key>.webp`；`pnpm hero:art`（`scripts/generate-hero-art.mjs`）导出 `public/images/hero/<skin>/<key>-{960,1440}.webp`（共 32 文件，约 0.85MB）。`og.jpg` / `assets/banner.jpg` 由 `scripts/generate-brand-assets.mjs` 从 `manga-default` 重新生成；旧 `hero-rainzen-*` 与 `assets/hero-rainzen-master.webp` 已删除。
- **图案风格**：`lib/scene-images.ts` 定义 `ArtStyle = 'manga' | 'clay'`（默认 manga）、`ART_STYLE_STORAGE_KEY = 'sott-art-style'`、每个场景的 `art[skin].{small(960),large(1440)}`。`layout.astro` 头部内联脚本在首帧前写入 `<html data-art-style>`；Hero 图层通过内联 CSS 变量 `--art-manga-960/1440`、`--art-clay-960/1440` + CSS 选择 `html[data-art-style='clay']` 切换，**首帧即目标风格、只下载当前风格**（实测 clay 首屏无 manga 主图请求）；切换时 `HeroStage` 保留旧风格层 560ms 交叉淡出。`HeroAmbient` 用同一组变量。
- **图文映射**（`scene-content.ts` / `use-scene-content.ts`，2026-12-20 修订后所有状态都有小标题/描述）：未选任何声轨（empty）、以及**未显式选择过的默认预设 SC-01** → 默认主图 + 「云舒雨落 / 静谧自成」+ 新写的默认描述（贴合雨滴涟漪主图：`雨滴坠入深潭，涟漪轻漾，落叶随波浮动；远处灯火朦胧，伴你在雨声里慢慢深呼吸，安然入眠。`）；6 个快捷声景预设 → 各自场景图 + 四字两行短标题 + 现成场景描述（`mixer.presets.*Desc`）；8 个混音台经典场景 → 默认主图 + 默认标题 + 各自现有场景描述（`CLASSIC_SCENE_COPY`，`mixer.scenes.*Desc`）；自定义混音与匹配到本机/云端已保存方案 → 自定义混音主图 + 「随心混响 / 自在听雨」+ `mixer.customDesc`。SC-01 需经快捷声景卡显式选择，由 `stores/sound.ts` 的非持久化 `chosenPreset` 记录。

### 5.4 概览与预设
- `quick-scenes.tsx` 头部提供「快捷声景 / 我的预设」分段切换：快捷声景为 6 张预设卡；我的预设分「本机保存」（`stores/preset.ts`，本地 `moodist-presets`）与「云端方案」（`stores/cloud-mixes.ts`，登录后 `load(user.id)`）两组卡片，可载入播放/删除；未登录显示登录提示（派发 `OPEN_ACCOUNT_EVENT`）。
- 保存方案：菜单「我的预设」、混音台工具栏「保存方案」、混音信息条「恢复场景」旁按钮均打开 `PresetsModal`（<List> 重命名/删除/播放，<New> 保存本机当前混音，<CloudMixes> 登录后保存/导入/重命名/删除云端方案）。

### 5.5 工具标签页
- `lib/tools.ts`：9 个 ToolId（`sleepTimer, countdown, notepad, todo, breathing, binaural, isochronic, lofi, radio`）、`DEFAULT_TOOL_LAYOUT`、`sanitizeToolLayout`（允许空数组、拒绝重复/未知/过长）；已取消分类概念。
- `stores/tool-layout.ts`：`layout`（有序可见卡片）、`addTool / removeTool / toggleTool / moveTool(id,target,placement) / reset / setLayout`，本地持久化 `sott-tools-layout`。
- `components/tools/tools-panel.tsx`：单一 3 列网格按 `layout` 顺序渲染全部卡片（无分组标题、无分类眉标、标题旁不再显示「N 张卡片」计数；「管理卡片」按钮位于「静心工具」标题同一行右侧，副标题在下一行）。**拖拽已由标题左侧手柄改为长按卡片标题行**：整块 `.cardHead`（图标 + 标题，× 移除按钮除外）为拖拽热区；鼠标按住即拖，触屏/手写笔长按 400ms 触发（移动 > 8px 或提前松手即取消并正常滚动；拖拽期间非被动 `touchmove` 阻止页面滚动，触发时 `navigator.vibrate(10)`）。长按中标题行渐显 accent-soft 底色（`pressFill` 400ms），触发后原卡抬起（`data-drag-source`：上移 2px + scale 1.02 + accent 边/光晕），ghost 浮层带 `ghostIn` 弹出动画；落点卡 accent 高亮，指针停在视口上下边缘 84px 内以最高 14px/帧自动滚动（避让顶栏与 dock 各 112px）。**已移除方向键排序**。管理面板「恢复默认」带 `:active` 按压反馈，点击后卡片以 35ms 间隔依次 `cardEnter` 落入并弹出 snackbar「已恢复默认卡片布局」（`tools.resetDone`）；`OPEN_TOOL` 事件（快捷键 Shift+Alt+T/C/N/T/B）会自动补回被移除的卡片、滚动并高亮。`ToolsPanel` 现包裹 `SnackbarProvider`。
- 云端同步：登录后 `GET /api/tools-layout` → 若有服务端布局则覆盖本地；若为 `null` 则把当前本地布局 `PUT` 上去；之后本地变更 450ms 防抖 `PUT`。
- 工具内容：睡眠定时器复用 `stores/sleep-timer.ts`（`start(minutes)` / `clear()`，与 dock 倒计时同步）；倒计时用 `useSoundEffect('/sounds/alarm.mp3')`；便签/待办复用本地 store（待办复选框选中态为 accent）；**呼吸引导**（`tool-bodies/breathing-tool.tsx` + `stores/breathing.ts`）：圆圈本身是 `<button>`（`aria-pressed`，点击启停），布局圆左文右，空闲显示「点击圆圈启动呼吸引导」+「4-7-8 节律 · 跟随圆圈呼吸」，运行时内圈随阶段缩放（吸气 4s / 屏息 7s 琥珀边 / 呼气 8s）并在圆内逐秒倒数 4→3→2→1 → 7→… → 8→…，右侧显示阶段名 +「再次点击圆圈停止」；双耳/等时用 Web Audio 振荡器；Lofi 为 YouTube 嵌入；音乐电台用 Radio Browser API（IntersectionObserver 可见后才拉取，离线显示重试态）。
- 工具按钮与控件样式：`.btn` 为玻璃控件胶囊（`--glass-control-bg` + border + shadow，悬停 accent 边框），`.btnPrimary` 为 accent-soft 胶囊（悬停实心 accent），运行态加 `.btnActive`（实心 accent，禁用时保持不透明）；`.radioPlay` 圆形播放键与 Hero 播放键同一配方（玻璃 → 播放态 accent-soft + 光晕）；共享 `Slider` 与 `Checkbox` 选中/进度色均为 accent，不再使用金色。
- 主菜单 `toolbar/menu/menu.tsx`：三组 — ①语言切换、主题（跟随系统/浅色/深色）②我的预设、随机选择声音、分享声音组合 ③设置、快捷键、关于；`AboutModal` 展示版本、声音数、开源状态、仓库链接 `https://github.com/TTITion/sott`。

## 6. 后端与部署

- **入口**：`server.mjs` 读取 `astro build` 产物；处理 `TZ`/`LOG_LEVEL`/`LOG_FORMAT`/`LOG_COLOR`/`LOG_DIR`/`LOG_MAX_SIZE`/`LOG_MAX_TOTAL_SIZE`/`TRUST_PROXY`（默认 `false`）/`PORT`/`HOST`。日志（`server.start`、`http.request`、`auth.*`、`mix.*`、`tools.layout.save`、`settings.save`）由 `src/lib/server/logging.js` 输出：默认 `LOG_FORMAT=pretty` 单行可读文本 `日期 时间 [标签] 级别 内容`（标签为事件前缀大写 `HTTP / SERVER / AUTH / MIX / TOOLS / SETTINGS / API`，宽 8 对齐；级别 `INFO / WARN / ERROR / DEBUG`；访问日志为 `方法 路径 状态码 · 耗时 · IP · 简化 UA`，UA 简化为「浏览器主版本 / 系统」如 `Edge 159 / Windows`、`curl 8`），`LOG_FORMAT=json` 输出 JSON Lines 并保留原始 UA。着色模式 `LOG_COLOR=auto|always|never`（默认 `auto`：仅 TTY 且无 `NO_COLOR`；Dockerfile/compose 设 `always` 以便 `docker logs -f` 显示颜色；文件 sink 始终无色）；设置 `LOG_DIR`（镜像/compose 默认 `/app/logs`，挂在 `sott-logs` 卷）时同时追加到 `sott.log`，达到 `LOG_MAX_SIZE`（默认 `10m`）轮转为 `sott-<UTC时间戳>.log`，目录内总量不超过 `LOG_MAX_TOTAL_SIZE`（默认 `50m`，删除最旧归档）；`server.mjs` 与打包后的应用通过 `globalThis` 共享同一文件 sink。静态文件与预渲染 HTML 不经过 Astro middleware，因此 `server.mjs` 在交给 handler 前为全部响应设置 `X-Content-Type-Options`、`Referrer-Policy`、`X-Frame-Options`、`Permissions-Policy`，并在 HTTPS 部署下设置 `Strict-Transport-Security`（与 `src/middleware.ts` 对 SSR/API 的设置一致）。
- **配置**：`lib/server/config.ts`：`DATA_DIR`、`SOTT_DB_PATH`、`ALLOW_REGISTRATION`、`SESSION_TTL_DAYS`、`COOKIE_SECURE`/`SITE_URL`、`BCRYPT_COST`、`MAX_MIXES_PER_USER`、`TRUST_PROXY`（默认 `false`）、限流参数等。
- **数据库**（`lib/server/db.ts`，`user_version` 迁移）：
  - v1：`users`、`sessions`、`mixes`、`auth_attempts`。
  - v2：`tool_layouts (user_id PK REFERENCES users ON DELETE CASCADE, layout TEXT, updated_at TEXT)`；`getToolLayout(userId)` / `saveToolLayout(userId, layout)`（UPSERT）。
  - v3：`user_settings (user_id PK REFERENCES users(id) ON DELETE CASCADE, settings TEXT, updated_at TEXT)`；`getUserSettings(userId)` / `saveUserSettings(userId, json)`（UPSERT）。
- **API**：`POST /api/auth/register|login|logout`、`GET /api/auth/me`、`GET/POST /api/mixes`、`GET/PUT/DELETE /api/mixes/[id]`、`GET/PUT /api/tools-layout`（PUT 校验同源、仅允许 `layout` 字段、`sanitizeToolLayout` 失败返回 `INVALID_INPUT`）、`GET/PUT /api/settings`（登录用户；PUT 同源、仅允许 `settings` 字段，`sanitizeSyncedSettings` 校验 `alarmVolume/globalVolume(0..1 夹取) / artStyle(manga|clay) / theme(dark|light|system)`，拒绝未知键与非法值，缺失键取默认值；`settings` 为 null 表示该账号尚未保存过）、`GET /api/health`。
- **云端设置同步**（`lib/settings-sync.ts`、`components/cloud/cloud-settings-sync.tsx`，挂载于顶栏 `TopbarActions`）：登录后先 `GET /api/settings`，有云端记录则以云端覆盖本地（音量、图案风格、主题、**语言**）；无记录则把当前本地设置 `PUT` 上去；之后本地任何设置变化 500ms 防抖 `PUT`。未登录只写本地（`moodist-settings`、`moodist-theme`、`sott-art-style`、`sott-language`）。语言：`applyLocalePreference` 在云端语言与当前页不符时写入 localStorage/cookie 并跳转对应 `/en`、`/` 路由；`switchLocale` 改为异步，登录状态下先 `PUT` 合并后的设置（含新语言与当前音量/主题/风格）再跳转，避免刷新后被旧云端语言回滚。`GET/PUT /api/settings` 的 `sanitizeSyncedSettings` 增加 `language (zh-CN|en)`。
- **PWA**：`astro.config.mjs` 中 `generateSW` 仅预缓存 JS/CSS/HTML/字体/图标（约 1.40 MB，78 项），忽略 `sounds/**`、`og.jpg`；`runtimeCaching` 对 `/sounds/*.mp3|wav`（`sott-audio-v1`）与 `/images/hero/*.webp`（`sott-hero-art-v1`）使用 `CacheFirst`。
- **react-icons 构建插件**：`astro.config.mjs` 的 `reactIconsEsm()` 将 `react-icons/<pack>` 解析为虚拟 ESM 模块（内联 `iconContext/iconBase` 运行时代码，去掉对 `../lib` 的无扩展名目录导入），使 dev/build SSR 与客户端摇树都正常。
- **Docker / CI**：`Dockerfile`、`docker-compose*.yml`、`.github/workflows/ci.yml`、`docker-publish.yml`（行为不变）。

### 6.1 安全与反向代理部署（v0.3.0 审计修复）

- **客户端 IP 与 `TRUST_PROXY`**：默认 `false`，直接暴露时忽略所有转发头并取 socket 地址；仅在反向代理后显式设为 `true`。开启后 `resolveClientIp`（`lib/server/logging.js`）取 `X-Forwarded-For` **最后一个**非空条目（代理追加的真实来源），缺失时回退 `X-Real-IP`；`server.mjs` 会把结果写入内部头 `x-sott-client-ip`（先删除客户端自带的同名头），限流与日志共用该受信值。反向代理必须设置或覆盖 `X-Forwarded-For`、`X-Forwarded-Host`、`X-Forwarded-Proto`（Nginx：`$proxy_add_x_forwarded_for` / `$host` / `$scheme`；Caddy 默认追加）。
- **同源校验（`assertSameOrigin`，`lib/server/http.ts`）**：写接口（7 个方法：register/login/logout/mixes POST/mixes PATCH/mixes DELETE/tools-layout PUT）均先调用。预期来源优先取 `SITE_URL`（origin）；未设置且 `TRUST_PROXY=true` 时取代理转发的最后一个 `X-Forwarded-Host` + `X-Forwarded-Proto`（仅接受 http/https，缺省 https）；否则取请求自身 origin。缺失 `Origin` 时放行（SameSite=Lax + 强制 JSON 已挡住跨站表单，兼容非浏览器客户端），`Sec-Fetch-Site: cross-site` 直接拒绝。
- **Astro 内置同源检查关闭**：`astro.config.mjs` 设置 `security.checkOrigin: false`。原因：`security.allowedDomains` 需在构建时写死域名，而本项目的 `SITE_URL` 是运行时变量；未配置 `allowedDomains` 时 Astro 会把 `Origin` 与 `http://localhost:8080` 比较，在 HTTPS 反代后会把无请求体的同源请求（`POST /api/auth/logout`、`DELETE /api/mixes/:id`）误判为跨站并返回 403。应用层 `assertSameOrigin` 覆盖全部写接口。
- **请求体上限**：`readJsonObject` 用 `request.body.getReader()` 流式读取并累计字节数，超过 64 KB（`JSON_BODY_LIMIT_BYTES`）立即 `reader.cancel()` 并返回 `413 PAYLOAD_TOO_LARGE`；`Content-Length` 仅作提前拒绝，不依赖它（缺失或伪造时由流式计数兜底）。
- **登录限流预占**：`authenticate` 在 `bcrypt` 之前同步完成两项配额检查并各写入一条 `auth_attempts`（`reserveLoginAttempt`），消除并发突发绕过窗口；成功后删除本次 IP 预占记录（失败计数保留）并清空该用户名失败记录（`releaseSuccessfulLogin`）。注册限流原本即为同步「先查后记」。
- **安全响应头**：`Permissions-Policy: camera=(), microphone=(), geolocation=()` 全站所有响应；`Content-Security-Policy`（v0.3.9 起强制启用，放行自托管资源、`youtube-nocookie.com` / `youtube.com` 与 `all.api.radio-browser.info`）；`Strict-Transport-Security: max-age=15552000`（不含 `includeSubDomains`）仅在 HTTPS 部署输出——直连 TLS、`SITE_URL=https://…`、`COOKIE_SECURE=true`、或 `TRUST_PROXY=true` 且可信代理传入 `X-Forwarded-Proto: https`。`src/middleware.ts` 负责 SSR/API，`server.mjs` 负责静态文件与预渲染 HTML（含 `X-Content-Type-Options`、`Referrer-Policy`、`X-Frame-Options` 与静态资源 `Cache-Control`）。
- **迁移脚本**：`scripts/migrate-wheesys-db.mjs` 创建新目标库后仅在 `user_version < 1` 时写入 `PRAGMA user_version = 1`，不降级更高版本库；首次启动自动执行 v2 创建 `tool_layouts`、v3 创建 `user_settings`。
- **部署配置建议**：HTTPS 反代场景设 `SITE_URL=https://实际域名`、`TRUST_PROXY=true`（代理覆盖转发头）；纯 HTTP 或直接暴露 8080 时保持 `TRUST_PROXY=false`。`COOKIE_SECURE` 通常留空由 `SITE_URL` 推导。审计中未实施项：SEC-003 代码默认值改严（用上述环境变量解决）、SEC-006 登录时序枚举、SEC-009 共享浏览器布局串号、SEC-010 待办 store 校验、SEC-011 Actions 固定 SHA。

## 7. 命令与验证

```bash
pnpm install
pnpm dev
pnpm build
pnpm start:prod
pnpm check       # biome check .
pnpm typecheck   # astro check
pnpm test        # vitest run（123 项 / 13 文件）
pnpm smoke:api   # SMOKE_BASE_URL，默认 http://127.0.0.1:8080
pnpm brand:assets
pnpm hero:art      # 由 assets/hero-art/ 母图重新导出 32 个 hero webp
```

- 提交前校验顺序：`biome check .` → `astro check` → `vitest run` → `astro build`。
- 本机注意：全局 PATH 无 `pnpm`，用 `node "C:/Users/TITion/AppData/Local/npm-cache/_npx/befc1f3f601ebb2e/node_modules/pnpm/bin/pnpm.cjs" <cmd>`；`node_modules/.bin/*` 可直接运行。
- 开发服务器长时间运行 + 大量改动后 HMR 可能缓存错乱（React "Element type is invalid" / CSS Modules 空）：重启 `astro dev`。
- Astro 模板 `<style>` 不作用于 React 岛内部节点，岛内样式放 `.module.css`。
- 新增 i18n 词条需同时改 `zh-CN.ts` 与 `en.ts`（`tests/i18n.test.ts` 校验键集合、占位符与已用键存在）。

## 8. v0.3.9 主要变更（2026-12-28）

- **全站品牌升级为 Sott（B1 组合标识）+ PWA 暗色系列**：顶栏改用内联双主题 SVG 标识（`48px` + `8px` 间距 + `Sott` / `Tuned To Quiet`），自托管 `Oxanium`（`500/600`）字体；页面元数据、manifest、关于/登录弹窗、便签文件名、媒体会话与 `livePills` 统一为 `Sott · Tuned To Quiet`；PWA 与 Apple Touch 图标默认回归暗色白芯版。
- **全面优化与安全加固**：WCAG AA 对比度修正、`Modal` A11y 与引用计数滚动锁、Store 反序列化校验（移除 `deepmerge`/`uuid`/`workbox-window`）、脑波工具去重与等时音去爆音、倒计时防漂移、`AudioEngine` 竞态修复、首屏按需懒加载（`StoreConsumer` 幂等、`js-confetti`/`SoundSearch`/弹窗/`react-youtube` 懒加载、`MixerPanel`/`SoundLibrary` `client:visible`）、异步批量日志、静态资源长效缓存头、强制 `Content-Security-Policy`、dummy bcrypt 防枚举（SEC-006）、Actions full SHA 与 `node:24-alpine` digest 固定、`pnpm audit` 接入 CI、新增 `tests/hardening.test.ts`。（SEC-009 按用户要求暂缓。）

## 8.1 v0.3.8 主要变更（2026-12-20）

- **移动端 Hero 全幅画报 + Ambilight 色彩外溢**：≤960px 取消圆角卡片，画报 100% 完整锐利（无 mask）全幅铺开——`≤640px` 保持 `aspect-ratio: 16/9`（390px 下 390×219.4），641–960px 高 `clamp(250px, 36vw, 340px)`，`.hero` 顶部不留白紧贴顶栏；`.hero` 设 `overflow-x: clip; overflow-y: visible`（基础 `overflow: hidden` 会裁掉氛围层，必须显式恢复纵向可见），`.art` 用 `width: 100vw; margin-inline: calc(50% - 50vw)` 全幅出血、无边框/圆角/阴影/文字蒙版。`<HeroAmbient />` 仅 ≤960px 显示并作为纯色彩外溢层：`inset: -140px 0 -220px`（向上钻到毛玻璃顶栏背后、向下漫过 CTA 至快捷声景顶部），`.ambient` 双向 `linear-gradient` 羽化遮罩（`transparent 0% → 55% 18% → #000 32%–58% → 35% 80% → transparent 100%`），`.layer` 暗色 `opacity: .85; filter: blur(36px) saturate(1.35); transform: translateZ(0) scale(1.12)`、亮色 `opacity: .4; filter: blur(36px) saturate(1.15) brightness(1.12)`，`.image` `background-position: 62% 50%` 且 `≤640px` 复用 `--art-*-960` 960w 图；快捷声景 `.section` 增加 `position: relative; z-index: 1` 避免标题/卡片被光晕层压住（`.inner` 已 z1，顶栏 z40 天然在其上）；`--topbar-bg` 调透（暗 `76%/62% → 55%/42%`、亮 `72%/56% → 62%/46%`，全局 token）让外溢色彩透过毛玻璃顶栏，桌面端布局与画报不变。
- **PWA 图标改用亮色版 LOGO**：`scripts/generate-brand-assets.mjs` 改为从源包亮色图生成 PWA 图标——`public/assets/pwa/192.png` ← `icon-192x192-light.png`、`512.png` ← `icon-512x512-light.png`、`128/256.png` 由 512 light 缩放出图；`public/apple-touch-icon.png` 改为 `icon-512x512-light.png` + `#f3f5f8` 浅色底 180px。manifest 图标路径不变（`/assets/pwa/{128,192,256,512}.png`），亮色版内部为深海军蓝笔画，便于浏览器/启动器在浅色底板生成对比完整的图标；浏览器 favicon、`public/brand/icon-512.png` 媒体封面仍为暗色白芯版，网页默认主题仍为暗色，manifest `background_color #080b10` / `theme_color #0b1017` / `display: standalone` 不变。已安装的旧 PWA 需卸载重装或等 WebAPK 刷新清单才会换新图标。
- **版本**：`package.json`、`src/lib/site.ts`（APP_VERSION）、`.env.example`、`docker-compose.example.yml`、README 中英版本号统一为 `0.3.8`。
- **验证**：`biome check .` 0 issue、`astro check` 0 errors / 0 warnings、Vitest 116/116（12 文件）、`astro build` 成功（PWA 预缓存 68 项 / 1386.23 KiB）、`smoke-api` 38/38；无头 Edge 实测移动端 320–1440（移动/桌面上下文）、明暗、中英、clay、6 个快捷场景共 25 用例 0 问题（主图 mask=none 且 16:9 几何正确、ambient 范围 = hero ±(-140/+220) 且 mask/opacity/filter/scale 正确、顶栏/快捷声景/CTA 命中测试通过、CTA 切换正常、无横向溢出、>960 桌面不变）；PWA 图标在 dev/prod 双端 HTTP 校验字节一致、像素抽样为亮色版深海军蓝内芯、favicon 仍为白色内芯，全新浏览器上下文默认 `data-theme=dark` / `theme-color #0b1017`。


## 8.1 v0.3.7 主要变更（2026-12-20）

- **PWA 状态栏修复（回退 fullscreen）**：manifest 删除 `display_override: ['fullscreen', 'standalone']`，只保留 `display: 'standalone'`。Chromium 会以 `display_override` 数组首个受支持模式启动已安装 PWA；`fullscreen` 下状态栏图标被隐藏、状态栏/导航栏与屏幕挖孔区被强制涂成纯黑且 `theme_color` 被忽略，导致 Android 安装后顶部出现一条不可读的纯黑区域（亮色主题也不变色）。改回 `standalone` 后状态栏恢复显示并跟随 `meta[name="theme-color"]`（暗 `#0b1017` / 亮 `#fcfcfd`）。`layout.astro` 的 apple metas 与 `lib/theme.ts` 的 `applyTheme()` 不变；已安装的旧 PWA 需卸载重装（或等 WebAPK 后台刷新清单）才会生效。
- **账号入口已登录态还原为小圆点**：撤销 v0.3.6 的「整体琥珀填充」样式，恢复 v0.3.5 的玻璃圆钮 + 右上角 7px 琥珀圆点（`account-button.module.css` `.dot`：`--color-amber` 底、`--color-background` 描边、`--color-amber-soft` 外圈）；`account-button.tsx` 去掉 `styles.signedIn`，恢复登录后条件渲染圆点；弹窗内用户名与退出按钮保持琥珀。
- **版本**：`package.json`、`src/lib/site.ts`、`.env.example`、`docker-compose.example.yml`、README 版本号统一为 `0.3.7`。
- **验证**：`biome check .` 0 issue、`astro check` 0 errors / 0 warnings、Vitest 116/116（12 文件）、`astro build` 成功（PWA 预缓存 68 项 / 1392 KiB）、`smoke-api` 38/38；构建产物与运行中服务的 `manifest.webmanifest` 仅 `"display":"standalone"`、无 `display_override` / `fullscreen`；无头 Edge 390×844 实测登录后账号按钮仍为玻璃底、仅多出 7×7px 琥珀圆点，点击亮色后 `meta[name="theme-color"]` `#0b1017 → #fcfcfd`。

## 8.2 v0.3.6 主要变更（2026-12-20）

- **账号入口已登录态**：已登录时账号按钮整体改为琥珀色（`--color-amber` / `--color-amber-soft` / `--color-amber-border`，带柔光外圈），并移除右上角状态圆点（v0.3.7 已回退为玻璃圆钮 + 琥珀小圆点）。
- **PWA 全屏与状态栏**：manifest 增加 `display_override: ['fullscreen', 'standalone']`（Android 全屏隐藏状态栏；v0.3.7 因 fullscreen 导致顶部黑条与 `theme_color` 失效已移除，只保留 `standalone`）；补充 `mobile-web-app-capable`、`apple-mobile-web-app-capable`、`apple-mobile-web-app-title` 与 `apple-mobile-web-app-status-bar-style` meta，暗色 `black-translucent` 让顶栏背景延伸到状态栏下方，亮色通过首帧脚本与 `applyTheme()` 切为 `default`。
- **移动端 Hero 背景收束**：`HeroAmbient` 在 ≤960px 下由 `inset: -10px 0` 改为 `inset: -10px 0 0`（不再向下溢出 Hero 10px），并在底部增加 44px 渐隐遮罩；修复模糊画作背景在「快捷声景 + 6 组预设」标题行顶部裁出硬边灰带的问题（亮色主题更明显）。
- **首屏音频池告警**：`useSoundEffect` 改为首次调用 `play()` 时才创建 `Howl({ html5: true })`，避免 Howler 解锁池尚未填充时构造 HTML5 音频对象而输出 `HTML5 Audio pool exhausted`。
- **表单字段无障碍警告**：为全部原生 `input` / `select` / `textarea` 与搜索框补齐 `id` / `name` 属性，消除浏览器 “A form field element should have an id or name attribute”。
- **控制台 preload 告警**：`preload ... request credentials mode does not match` 来自 Cloudflare Rocket Loader 对 ES module 脚本的改写，已在 Cloudflare 后台关闭 Rocket Loader，代码侧不保留绕过钩子。
- **版本**：`package.json`、`src/lib/site.ts`、`.env.example`、`docker-compose.example.yml`、README 版本号统一为 `0.3.6`。

## 8.3 v0.3.5 主要变更（2026-12-20）

- **移动端状态栏与顶栏底色统一**：`THEME_COLORS` 改为顶栏上缘实际颜色（暗 `#0b1017` / 亮 `#fcfcfd`），首帧内联脚本与 `applyTheme()` 同步更新 `theme-color`，manifest `theme_color` 一致；保留 `viewport-fit=cover`、顶栏 `env(safe-area-inset-top)` 延伸与 `html` 主题背景。安装后的 PWA 状态栏与顶栏无缝同色；普通浏览器标签页的系统状态栏无法由网页绘制（平台限制，仅能通过 `theme-color` 让地址栏/工具栏同色）。
- **声景库移动端标题行**：`≤640px` 网格为 `title selection / subtitle / cats / search`，「已选 N 轨」胶囊 + 「清空」按钮移到「自然声景库 84 / 84」同行右侧；计数采用 `min-width: 2ch` 等宽占位、标题不换行省略兜底；320–390px 中英文实测不换行、不溢出、无截断；英文标题精简为 `Sound Library`。
- **README 与文档整理**：`README.md` 默认简体中文，英文迁至 `README.en.md`；`UPSTREAM.md` / `NOTICE.md` 合并入 README 后删除（`README.zh-CN.md` 一并删除）；修正过期描述并同步 GitHub About（简介/主页/9 个 topics）；删除未引用的 `src/hooks/use-local-storage.ts`。
- **git 历史重写瘦身**：用 git-filter-repo 从全部 21 个提交中剔除 202 个当前不存在的历史路径（约 25 MB：旧双耳 wav 13.2 MB、旧品牌图/PDF 约 6 MB、旧图标/旧 PWA 图标/早期主图等）；HEAD 树哈希不变；`.git` 128 MB → 108 MB；历史 tag 同步重写并强制推送。
- **CHANGELOG 重写**：仅保留 RainZen 0.2.0 以来版本记录（中文），删除上游 Moodist 历史日志。
- **版本**：`package.json`、`src/lib/site.ts`、`.env.example`、`docker-compose.example.yml`、README 版本号统一为 `0.3.5`。

## 8.4 v0.3.2 主要变更（2026-12-20）

- **场景图文联动 + 两套图案风格**：16 张新主图（日系漫画 / 3D 黏土微缩）导出 960/1440 webp；默认/经典场景/未显式选择的 SC-01 → 默认主图 +「云舒雨落 / 静谧自成」；6 个快捷声景 → 各自场景图 + 专属短标题；自定义混音与已保存方案 → 自定义混音主图 +「随心混响 / 自在听雨」。设置弹窗与主菜单新增「图案风格」切换（默认日系漫画），`<html data-art-style>` 首帧前写入 + CSS 变量换图，首帧即目标风格且只下载当前风格；`og.jpg`/`banner` 用新默认主图重生成。
- **云端设置同步**：DB migration v3 `user_settings` + `GET/PUT /api/settings`；登录后音量/主题/图案风格/语言随账号同步，未登录保存在本地。
- **Hero 画报版式（全端统一）**：>960px 全宽电影画报（`.art` 铺满 `.hero`、左侧深色 scrim + 底部暗角、文案叠加左侧；6 快捷声景 + 自定义共 14 张桌面端主图右对齐占 80% 宽，默认主图全幅）；≤960px 独立夜景画报卡片（≤640 为 16:9 卡片、CTA 在卡片下方通栏）；删除全端 tagline；`HeroAmbient` 仅 ≤960px 显示。
- **声景库工具行**：分类 chip 与搜索框之间新增「已选 N 轨」胶囊 + 移植自混音台的「清空」按钮（空态禁用、红 hover/按压、清空并停播提示）。
- **移动端 PWA 全屏 + dock**：`viewport-fit=cover`、顶栏 `env(safe-area-inset-top)` 向上延伸与状态栏融合、`html` 背景色、dock 底部安全区；`≤640px` dock 宽度 90%（封顶 360px）并压缩高度/内边距。
- **选中态统一 + 琥珀语义调整**：统一 `--selected-*` 配方；顶栏/分段开关/主题切换保留玻璃胶囊 + accent 强调；已载入=琥珀、播放中=accent（快捷声景与经典场景一致）；声景库条目选中改为经典场景同款；金色渐变 token 全部移除、主按钮改实心琥珀，账号已登录圆点/用户名/云端徽标等改琥珀，恢复场景/混音信息自定义态/声景库计数/工具定位高亮/菜单激活点改 accent。
- **工具页**：去掉「N 张卡片」、管理按钮移至标题行右侧；取消手柄改为长按整块标题行拖拽（触屏 400ms / 鼠标即拖，移动阈值 8px、底色渐显 + 卡片抬起 + ghost 弹出 + 触觉反馈）；恢复默认带按压/依次落入动画 + snackbar；混音台「清空」hover 仅限可悬停设备、增加按压反馈并在空混音时禁用。
- **日志**：pretty 格式改为 `日期 时间 [标签] 级别 内容`、UA 简化、`LOG_COLOR`（Docker 默认 `always`）。
- **本轮后续修订（2026-12-20 晚，未发版）**：`THEME_COLORS` 暗 `#0b1017` / 亮 `#fcfcfd` 同步 `theme-color` 与 manifest `theme_color`（原 `#080b10` / `#f3f5f8` 与顶栏上缘不完全一致）；声景库移动端把已选/清空移到标题行右侧（桌面版式不变），计数等宽占位并收紧窄屏，英文标题改为 `Sound Library`；`README.md` 改为默认中文（英文 `README.en.md`），合并 `UPSTREAM.md` 与 `NOTICE.md` 后删除旧文件，删除未引用的 `src/hooks/use-local-storage.ts`，修正 README 过期描述（场景图文、PWA 68 项/1.35 MB、声音库约 105 MB、`/api/settings`、migration v3、目录结构）。
- **资源清理与镜像瘦身**：删除无引用的 `public/sounds/binaural/*.wav`（5 个，13.2MB，旧双耳节拍遗留；现双耳/等时音由 Web Audio 生成）、旧品牌文件 `brand/rainzen-hero.jpg` / `brand/rainzen-brand-guidelines.pdf`、未引用图标 `public/favicon-64x64.png` / `brand/icon-128/192/256.png` / `brand/logo-1024×2`（同步精简 `generate-brand-assets.mjs`）；`.dockerignore` 排除 `brand/ assets/ docs/ .husky/ .vscode/ audit/ worklogs/`；运行镜像只复制 `backup-db.mjs` / `migrate-wheesys-db.mjs` / `reset-password.mjs`，不再携带 `smoke-api.mjs` 与生成脚本。

## 8.5 v0.3.1 主要变更（在 v0.3.0 基础上）

- **可读日志与轮转落盘**：默认 `LOG_FORMAT=pretty` 单行可读日志（`LOG_FORMAT=json` 可切回）；`LOG_DIR` 下落盘 `sott.log` 并按 `LOG_MAX_SIZE`（默认 10m）轮转、`LOG_MAX_TOTAL_SIZE`（默认 50m）限制总量；Dockerfile/compose 新增 `/app/logs` 与 `sott-logs` 卷；CI 同步校验 pretty、json 与文件日志。
- **LOGO 锁排与移动端**：文字标志整体下移 2px（听雨更贴近图形中线）；移除 `≤380px` 隐藏文字规则（360/320 宽显示完整 LOGO + 听雨/RAINZEN）；全站 `-webkit-tap-highlight-color: transparent` 消除移动端点击选中方框。

## 8.6 v0.3.0 主要变更

- **安全加固（发布前代码审计修复）**：`TRUST_PROXY` 默认 `false`，开启时 `X-Forwarded-For` 仅取代理追加的最后一跳（回退 `X-Real-IP`）；`assertSameOrigin` 优先 `SITE_URL`，转发头仅在 `TRUST_PROXY=true` 时采信；`readJsonObject` 流式读取并硬限制 64 KB（分块上传超限立即 413）；登录限流改为 bcrypt 前同步预占（并发突发无法超额），成功登录释放 IP 预占并清空用户名失败记录；`Permissions-Policy` 全站、HTTPS 下输出 HSTS（`max-age=15552000`），`server.mjs` 为预渲染 HTML/静态资源补齐安全头；关闭 Astro 内置 `security.checkOrigin`（反代 HTTPS 下会误拒无请求体的同源 logout/DELETE），由应用层 `assertSameOrigin` 统一防护；`migrate-wheesys-db.mjs` 为新库写入 `user_version = 1`。详见 §6.1。
- **工具标签页 + 菜单重构**：9 张工具卡片（单一 3 列网格、无分组、任意拖拽排序、增删、云端持久化）、`/api/tools-layout` + `tool_layouts` 表、关于弹窗、快捷键跳转卡片；删除心流计时全部代码与词条；混音台侧栏工具卡片（WidgetRail、相关 store/lib/i18n/样式与呼吸 store）全部删除，工具统一在「工具」页。
- **第四轮界面优化**：浏览器标签 ICO/favicon 固定使用暗色主题版本（白芯，不再按 `prefers-color-scheme` 切换，浅色 favicon 移出 `public/`），顶栏 LOGO 仍随应用主题切换；方向键卡片排序移除（文案同步）；移动端拖拽加大手柄（38×40）并支持拖拽边缘自动滚动；顶栏品牌锁排（34px logo、左对齐文字、更小间距）、导航标签与实时/方案胶囊整体收紧，修复 961–1120px 区间标签被裁切的问题，顶栏高度桌面约 57px / 390px 移动端约 132px。
- **Hero 播放胶囊重设计**：金色按钮 + 31 柱频谱改为卡片玻璃胶囊（左侧 21 点滴落式频谱槽、中间固定宽度标签、右侧圆形播放/暂停键），复用 `--surface-glass` / `--glass-tile-bg` / `--glass-control-bg` / accent token（不再有独立 `--hero-play-*` token 与 blur）；空闲与播放两态胶囊与频谱槽等宽、始终 21 个点；播放时圆点按真实 FFT 在弹簧重力下跳动、暂停回落中线，空闲与 `prefers-reduced-motion` 静态不耗帧。
- **设计语言统一**：工具页所有开始/停止/添加/继续按钮、电台播放键、滑块与复选框去掉金色，统一为玻璃 + accent 语言（与声景卡片、Hero 播放胶囊一致），运行态为实心 accent；呼吸引导圆钮 + 逐秒倒数迁入工具卡片（原多呼吸法选择器移除）；顶部未播放时的 `−∞ dB` 改为纯文本 `−∞`（去掉拆分 span 与位移，随文本自然垂直居中）；弹窗通用按钮、关闭键、账号输入聚焦环与错误提示统一为玻璃圆角样式；工具/呼吸引导中英文命名与说明同步（呼吸引导 / Breathing Guide）。
- **概览我的预设**：快捷声景 / 我的预设切换，本机 + 云端方案卡片；混音台保存方案按钮两处。
- **交互修复**：声音库点击取消选中；声轨分类芯片不再被压缩错位；底部播放条收窄到 520px；弹窗/菜单层级高于顶栏与播放条；弹窗移动端适配；顶部胶囊基线对齐；未播放时 `−∞ dB` 直接以文本渲染（不再有对齐偏移）；混音台声轨 rack 全宽 3 列。
- **性能**：图标摇树（首屏 JS 24.0MB→0.65MB raw）、PWA 预缓存 142MB→1.8MB + 音频运行时缓存、音频声部按需挂载/卸载、去掉固定背景与页内卡片 blur、频谱去 `shadowBlur`/缓存尺寸/离屏停帧、隐藏标签页 `client:idle`。
- **图标与玻璃**：透明图标包全套启用（亮/暗 favicon、ICO、SVG/PNG logo、PWA/Apple Touch/媒体封面），删除旧月牙水滴图标系列；亮色玻璃 token 重做、弹窗旧式卡片统一为圆角玻璃、支持主题切换的透明顶栏 logo。**图标包更新**：`brand/transparent-icon-pack/` 换为竖条波形 + 琥珀圆点新版并 `brand:assets` 同步 `public/`。**品牌锁排定稿**（按用户草图「缩小英文是关键」迭代）：logo 与文字间距 3px，文字区 34px 高 flex 列垂直居中（听雨 14px 加粗保持主体地位，RAINZEN 缩至 7px / 字距 0.04em 作小号副标；≤640px 为 13px / 6.5px），品牌按钮宽 91.2→67.3px（390 宽 65.1px）；英文再左移 `-0.16em`（7 个等宽字符比两个汉字宽 0.16em，取一半抵消）与听雨水平居中对齐——实测墨迹中心桌面 听雨 51.88 / RAINZEN 51.75、390 均为 51.00（听雨墨迹 38.25–65.50 不变）；纵向墨迹：桌面听雨 7.0–20.0（中心 13.5，LOGO 中心 16.88）、RAINZEN 21.75–26.75（行间 1.75px，底边 26.75），390 听雨 8.0–20.0、RAINZEN 21.25–25.75（行间 1.25px）；与参考草图缩放对齐后逐项吻合（听雨中心 13.15、EN 21.35–26.2）。
- **文案**：标题/媒体统一 `RainZen 听雨 · 静谧自成` / 歌手 `RainZen`；修正快捷声景与声景库说明。

## 9. 已知事项 / 下一步建议

1. **场景主图扩展**：8 个混音台经典场景暂无专属主图（统一用默认主图）；如需可再补图并注册到 `resolveHeroScene`。
2. **移动端顶栏高度**：390px 下顶栏三行约 132px（已收紧品牌、标签与胶囊），如需可折叠实时胶囊或滚动隐藏。
3. **旧 i18n 词条**：清理旧组件后仍有部分未被引用的键（如 `menu.source`、`about.*` 等），不影响构建与测试；`widgets.*`、`tools.categories.*` 已随本轮删除。
4. **旧品牌文档/主图**：`brand/rainzen-hero.jpg` 与 `brand/rainzen-brand-guidelines.pdf` 已在 v0.3.2 清理时从当前版本删除，并在 v0.3.5 重写 git 历史时从全部旧提交中移除；图标源包保留在 `brand/transparent-icon-pack/`，主图母图保留在 `assets/hero-art/`。
5. **PWA 缓存**：`registerType: 'prompt'`，发版后旧客户端会触发 `Reload` 提示；调试样式异常先清 Service Worker / 强刷；首次播放某声音需联网，之后由 SW 运行时缓存。
6. **旧本地缓存键**：`sott-tools-layout` 正常沿用；旧侧栏模块的本地存储键（若曾写入）已不再读取，可忽略。
7. **Hero 频谱响应幅度**：圆点跳动采用参考实现的固定脉冲/弹簧参数（物理幅度上限约 10.5px）；若后续希望不同混音音量下跳动更夸张，可调 `step()` 内 `impulse` 增益与触发概率。
8. **呼吸引导范围**：工具卡片现只保留 4-7-8 圆钮引导（逐秒倒数）；原箱式/共振呼吸与旧 `breathing.exercises.*` 词条已移除，如需多呼吸法可在卡片内加回切换器。
9. **弹窗金色主按钮**：工具页内已去金色；账号/云端/预设保存与通用 Modal 的确认按钮仍保留品牌金色渐变（与 dock 播放键同一品牌语义），如希望全部改 accent 可再统一。
10. **审计项更新（v0.3.9）**：SEC-006（dummy bcrypt 防枚举）、SEC-008（强制 CSP）、SEC-010（Store 反序列化校验）、SEC-011（Actions 固定 SHA + Dockerfile digest + `pnpm audit`）已解决；SEC-003 保持纯 HTTP 自托管兼容并在启动日志输出 `secureCookies: false` 告警；SEC-009（共享浏览器跨账号上传）按用户指示暂缓。

## 10. 关键文件速查

| 想改什么 | 先看哪里 |
|---|---|
| 主题色 / 玻璃 / 层级 / 金色按钮 | `src/styles/variables/color.css`、`src/styles/base/base.css` |
| 顶栏 / 标签页 / 实时胶囊 / logo | `src/components/topbar/topbar.astro`、`live-pills.*`、`lib/tabs.ts` |
| 工具标签页 | `src/components/tools/tools-panel.tsx`、`tool-bodies/*`、`tools.module.css`、`lib/tools.ts`、`stores/tool-layout.ts` |
| 工具布局接口 / 数据表 | `src/pages/api/tools-layout.ts`、`src/lib/server/db.ts`（migration v2） |
| 概览预设 / 保存按钮 | `scenes/quick-scenes.tsx`、`mixer/mixer-panel.tsx`、`modals/presets/*`、`cloud/cloud-mixes.tsx` |
| 主菜单 / 关于弹窗 | `toolbar/menu/menu.tsx`、`items/*`、`modals/about/*` |
| 混音台 | `mixer/mixer-panel.tsx`、`mixer-panel.module.css`、`mixer/track-palette.tsx` |
| 音频引擎 / 内存 | `player/audio-engine.tsx`、`hooks/use-sound.ts`、`stores/sound.ts` |
| Hero 播放大按键 | `hero/hero-actions.tsx`、`hero/hero-actions.module.css` |
| Hero 频谱 | `hero/hero-meter.tsx`、`hero/hero-meter.module.css`、`lib/audio-analyser.ts` |
| 呼吸引导 | `tools/tool-bodies/breathing-tool.tsx`、`stores/breathing.ts` |
| 工具/共享控件颜色 | `tools/tools.module.css`（`.btn/.btnPrimary/.btnActive/.radioPlay`）、`slider/slider.module.css`、`checkbox/checkbox.module.css` |
| 图标 / 主图资产 | `brand/transparent-icon-pack/`、`assets/hero-art/`、`scripts/generate-brand-assets.mjs`、`scripts/generate-hero-art.mjs`、`layouts/layout.astro` |
| 场景图文 / 图案风格 | `lib/scene-images.ts`、`lib/scene-content.ts`、`lib/art-style.ts`、`hooks/use-scene-content.ts`、`modals/settings/*`、`toolbar/menu/items/art-style.tsx` |
| 云端设置同步 | `lib/settings-sync.ts`、`components/cloud/cloud-settings-sync.tsx`、`pages/api/settings.ts`、`lib/server/db.ts`（migration v3） |
| 日志着色/格式 | `lib/server/logging.js`、`lib/server/logging.d.ts`、`tests/logging.test.ts` |
| 构建 / PWA / 图标摇树插件 | `astro.config.mjs` |
| 后端与部署 | `server.mjs`、`src/lib/server/*`、`Dockerfile`、`.github/workflows/*` |
