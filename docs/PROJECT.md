# RainZen 项目文档（v0.2.0）

> 面向后续开发会话的完整技术交接文档。更新于 2026-12-18。

## 1. 项目定位与现状

- **产品**：RainZen（听雨）— 自托管自然声景混音 / 助眠 / 专注 Web 应用，基于 [remvze/moodist](https://github.com/remvze/moodist) 独立分支。
- **仓库**：https://github.com/TTITion/RainZen （默认分支 `main`）
- **当前版本**：`v0.2.0`（界面重设计大版本；上一版本 `v0.1.6`）
- **镜像**：`ghcr.io/ttition/rainzen:0.2.0`（推送 `v*` tag 后由 GitHub Actions 自动发布 amd64 + arm64，并自动创建 GitHub Release）
- **默认语言**：中文 `/`（别名 `/zh`），英文 `/en`；`/` 会按浏览器语言在未显式选择语言时跳到 `/en`
- **在线/本地**：`pnpm dev` 默认 4321；本轮开发用 `astro dev --host 127.0.0.1 --port 4343`

## 2. 技术栈

| 层 | 技术 |
|---|---|
| 框架 | Astro 7（`output: 'server'`, `@astrojs/node` standalone）+ React 19 Islands |
| 样式 | 原生 CSS + CSS Modules（PostCSS nesting）、双主题 CSS 变量 token；`astro.config.mjs` 构建钩子为产物补 `-webkit-backdrop-filter` |
| 状态 | Zustand 4（含 `persist` 中间件，localStorage） |
| 音频 | Howler.js 2 + Web Audio `AnalyserNode`（挂到 Howler `masterGain`） |
| 图标/动效 | react-icons（Bi/Io/Ri 等）、motion（`motion/react`）、Radix DropdownMenu |
| 字体 | `@fontsource` 经 Astro `experimental.fonts` / `astro:assets` Font API：Inter / Inter Tight / JetBrains Mono；中文走系统字体栈 |
| 后端 | Astro API Routes + better-sqlite3 + bcryptjs，独立 `server.mjs` 启动器 |
| PWA | `@vite-pwa/astro`（generateSW，prompt 更新） |
| 测试/规范 | Vitest 5（76 项）、Biome 2（0 error）、`@astrojs/check`、GitHub Actions CI |
| 部署 | 单容器多阶段 Dockerfile（linux/amd64 + arm64），数据卷 `/data`（SQLite） |

## 3. 目录结构（`src/`）

```
pages/
  index.astro / en.astro / zh.astro   → Layout + Home（同一套 React 岛，locale 由页面传入）
  api/auth/{register,login,logout,me}.ts
  api/mixes/index.ts, [id].ts
  api/health.ts
layouts/layout.astro        HTML 外壳、SEO/OG/hreflang、主题预设脚本、语言跳转脚本、PWA link、字体、Reload 岛
components/
  home.astro                Topbar + 三个 tab 面板（概览/混音台/声景库）+ PlayerDock
  topbar/                   topbar.astro（品牌/标签页/右侧容器）、topbar-actions.tsx、live-pills.tsx、
                            theme-toggle.tsx、account/account-button.tsx（账号弹窗在 account/）
  hero.astro                布局壳，挂载 HeroAmbient / HeroIntro / HeroActions / HeroStage
  hero/
    hero-intro.tsx          标题两行+简介（跟随场景文案注册表，内容变化淡入）
    hero-ambient.tsx        主图色系模糊光晕（跟随场景主图交叉淡入，向左淡出）
    hero-stage.tsx          主图（无边际渐变遮罩、场景图交叉淡入、alt 跟随文案）
    hero-actions.tsx        金色 CTA（内部嵌入 HeroMeter + 文案 + 播放/暂停圆钮）
    hero-meter.tsx          31 柱实时频谱胶囊（Howler masterGain FFT）
  scenes/quick-scenes.tsx   概览「快捷声景」6 张预设卡（载入并播放）
  mixer/
    mixer-panel.tsx         混音台：经典场景画廊 + 动态声轨 rack + 信息条 + 添加声轨弹窗入口
    widget-rail.tsx         侧栏模块（可拖拽/键盘交换、替换、恢复默认布局图标按钮）
    widgets/*               呼吸引导 / 助眠定时 / 心流计时 / 便签 / 待办
    track-palette.tsx       添加声轨弹窗（84 声音搜索+分类）
  library/sound-library.tsx 声景库（分类、搜索、选中开关、收藏等）
  player/
    player-dock.tsx         底部单一播放条（标题跟随方案、静音切换、音量、定时剩余）
    audio-engine.tsx        Howler 音频引擎（创建/更新/销毁 sound，全局音量，播放锁）
    player-dock.module.css
  toolbar/menu/             顶部「菜单」下拉（Radix）：语言/预设/分享/随机/定时/倒计时/心流/便签/待办/呼吸/
                            双耳/等时/Lofi/电台/设置/主题/快捷键/源码 + 对应弹窗与 toolbox
  modals/                   预设（本地+云端）、设置、快捷键、助眠定时、分享、呼吸、双耳、等时、Lofi、电台
  toolbox/                  countdown / flowmodoro / notepad / todo（旧菜单工具，与混音台侧栏模块并存）
  sound-search/             Cmd/Ctrl+K 声音搜索（cmdk）
  reload/                   PWA 更新提示
  store-consumer/           Zustand persist 水合（rehydrate）协调
  account/, media-controls/, snackbar/ 等
contexts/                   locale.tsx（LocaleProvider/useT）、snackbar
stores/                     sound / settings / preset / cloud-mixes / auth / widget / breathing / flow-timer /
                            sleep-timer / note / todo / flowmodoro / loading / api
lib/
  scenes.ts                 6 预设（SCENE_PRESETS / DEFAULT_PRESET=SC-01）+ 8 经典场景（CLASSIC_SCENES）
  scene-images.ts           主图注册表（PRESET_IMAGES / SCENE_IMAGES / responsiveSceneImage / resolveSceneImage）
  scene-content.ts          场景文案注册表（PRESET_COPY / SCENE_COPY / DEFAULT_SCENE_COPY / resolveSceneCopy）
  mix.ts, mix-identity.ts   混音快照、方案识别（preset/scene/saved/custom/empty）、标签 10 汉字截断
  audio-analyser.ts         基于 Howler.masterGain 的 AnalyserNode 单例
  tabs.ts, widgets.ts, theme.ts, modal.ts, motion.ts, event.ts, site.ts, sounds.ts, preset-migration.ts
  server/                   auth/config/db/http/logger/logging/mixes/session
hooks/                      use-is-playing（useIsPlaying/useAudibleCount）、use-mix-identity、use-scene-content、
                            use-close-listener、use-copy、use-local-storage、use-sound、use-sound-effect 等
i18n/                       zh-CN.ts / en.ts / index.ts（messages 需保持 zh/en 键集合一致）
styles/
  global.css → variables/index.css（color.css / typography.css）+ base/base.css
data/                       sounds.ts（8 类 84 个声音）、sound-ids.ts、sounds/* 分类数据
```

## 4. 界面与设计系统（v0.2.0）

### 4.1 双主题 token
- **暗色 `Obsidian night`**（默认）：`--rz-night #080b10`、`--rz-dusk #0f151e`、`--rz-gold #f5b041`、`--rz-accent #38bdf8`、`--rz-teal #407d8c`。
- **亮色 `Alabaster`**：浅雾底 `#f3f5f8` 系、天青 `#0284c7`、琥珀 `#d97706`。
- 主题存 `localStorage['moodist-theme']`（`dark|light|system`，保留旧键兼容），`layout.astro` 内联脚本在首屏前写入 `data-theme`。

### 4.2 玻璃与关键组件 token（`styles/variables/color.css`）
- `--glass-control-bg / -hover / -shadow / -shadow-hover`：控件级玻璃（顶栏按钮、标签胶囊、实时胶囊、声景库芯片等）。
- `--popup-glass-bg / border / highlight / shadow / blur`：弹窗、菜单、添加声轨/模块替换弹窗。
- `--dock-glass-bg / border / shadow`：底部播放条专用玻璃；暗色更深（`rgb(6 10 16 / 82%)`），亮色复用 popup-glass。
- `--gold-button-top/mid/bottom/border/foreground/icon/highlight/shadow`：金色主按钮与底部播放圆钮共用。暗色 #d7a24b / #be8a3d / #9e722c；亮色 #ee8a12 / #d97706 / #c56a05。主按钮为实色渐变 + `::before` 顶部柔光。
- `--hero-title-color` / `--hero-title-shadow`：主标题纯色（暗 #9db1c9 / 亮 #566f8e），无渐变字。
- `--hero-ambient-opacity` / `--hero-ambient-filter`：主图色系光晕强度与模糊滤镜。
- 文本不可选：`base.css` 对 `body` 设 `user-select: none`，输入框/文本域恢复可选。

### 4.3 版式
- 标题：`--font-display`（Inter Tight + 系统 sans），两行错落（第二行 `padding-left: 1.05em`，≤600px 0.9em；英文不缩进），字号 clamp(2.5rem, 4.4vw, 3.75rem)，≤600px clamp(2.05rem, 9.4vw, 2.6rem)。
- 主图：16:10 无边框，`hero-stage.module.css` 四边遮罩溶解；环境光晕由其模糊取色向左扩散（≤960px 改为下方上淡）。
- 断点：960px（Hero 单列、顶栏实时胶囊下移独立行）、640px/600px（紧凑字号）、560px（顶栏三行）、380/420px（实时胶囊精简：≤420 隐藏 `· 48 kHz`，≤360 进一步压缩字号与间距保持单行）。

### 4.4 顶栏结构
- 左：品牌 logo（原图 34×34 不裁切）+ 两行居中「听雨 / RAINZEN」（≤640 保留，≤380 仅 logo）。
- 中：三标签胶囊（`data-tab=overview|mixer|library`，`lib/tabs.ts` 切换；`#hash` 直达）。
- 右：`data-topbar-live` 两枚实时胶囊（`LivePills`）+ 账号圆钮 + 明暗切换 + 菜单按钮。
  - 左胶囊：`STANDBY|LIVE · 48 kHz · −16.2 dB`（≤420 隐藏 kHz 段；dB 为估算输出 `20*log10(avgVol*master)-6`）。
  - 右胶囊：`方案名 · N LAYERS`（保留 `data-mix-label` 与 title 全名，超过 10 汉字宽省略）。
  - 数字（48、dB、层数）用 `var(--color-accent)`。
  - 旧的 `StatusPill`（84 SOUNDS/PLAYING）与主图 HUD 已删除，不再存在重复状态。

## 5. 核心数据流

### 5.1 混音与播放
- `stores/sound.ts`：`sounds`（84 条 `{isSelected, volume, isFavorite, isOscillating}`）、`isPlaying`、不可变更新；初始选择由 `DEFAULT_PRESET`（SC-01 雨夜书房，5 层）派生，首屏为已载入未播放。无可用声音时强制暂停。
- `hooks/use-is-playing.ts`：`useIsPlaying()` = `isPlaying && 至少一条选中且 volume>0`；`useAudibleCount()`。
- `lib/mix-identity.ts`：`identifyMix(sounds)` → `preset | scene | saved | custom | empty`；`useMixIdentity()` 解析当前名称（预设 → 经典场景 → 本地/云端保存方案 → 自定义混音 → 尚未选择声音）并给 `presetId/sceneId/kind/label/fullLabel`。
- `lib/scenes.ts`：
  - 预设 SC-01 雨夜书房 / SC-02 都市雨夜 / SC-03 夜行列车 / SC-04 山寺听雨 / SC-05 溪畔篝火 / SC-06 晨林鸟语（多元素多音效，概览卡只列元素名不显示配比）。
  - 经典场景 8 个：自然现场 `forest_shower/ocean_tide/summer_crickets/mountain_stream`；人类场合 `rainy_window/library_noon/late_office/cafe_rain`。混音台点击场景 → 载入其 levels 并按音量降序生成声轨；调音即变自定义，可「恢复场景」。
- `components/player/audio-engine.tsx`：Howler 实例管理、锁定态淡出、`useSoundEffect` 用于 alarm；`media-controls` 同步系统媒体会话。

### 5.2 实时频谱（HeroMeter）
- `lib/audio-analyser.ts` 在 Howler `masterGain` 接 `AnalyserNode`（fftSize 默认 512 → 256 bins，48 kHz）。
- `hero-meter.tsx`：31 根圆角细柱（canvas，DPR≤3）；对数等相对带宽 55–6500 Hz；`band = 0.6*peak + 0.4*avg`；逐段增益 `1 + 2.4*(i/31)^1.35`、总增益 0.58、`^1.05`，避免只跳左侧且不饱和；播放态冰青渐变 `#ffffff → #a5e9ff → #4cc9f5 → #0ea5e9` + 发光 + 白色端帽；空闲/静音为低亮缓波；支持 `prefers-reduced-motion`、离屏暂停（IntersectionObserver）。
- CSS 胶囊：实底 `#0c1a2a → #112a41`、天青描边、顶部内侧高光、深底部内阴影与外圈。

### 5.3 场景图文联动（后续扩展重点）
- **图片**：`lib/scene-images.ts`
  - 约定 `public/images/<name>-{960,1440,1920}.webp`（16:9，`responsiveSceneImage('/images/<name>')` 生成 src/srcSet，宽高 1536×864）。
  - 在 `PRESET_IMAGES[presetId]` 或 `SCENE_IMAGES[sceneId]` 登记；未登记/自定义混音回退 `DEFAULT_SCENE_IMAGE = /images/hero-rainzen-1440.webp`。
  - 生效位置：`HeroStage` 主图、`HeroAmbient` 左侧色系光晕（均 950ms 交叉淡入，旧层淡出后卸载）。
- **文案**：`lib/scene-content.ts`
  - `SceneCopy = { titleLine1Key, titleLine2Key, descriptionKey, imageAltKey }`（均为 `MessageKey`），`DEFAULT_SCENE_COPY` 指向现有 `hero.titleLine1/titleLine2/description/imageAlt`。
  - 在 `PRESET_COPY[presetId]` / `SCENE_COPY[sceneId]` 登记局部覆盖（缺省字段自动回落默认）。
  - 建议 i18n 命名：`hero.scenes.<camelId>.{titleLine1,titleLine2,description,imageAlt}`，需同时补 `zh-CN.ts` 与 `en.ts`（键集合必须一致）。
  - 生效位置：`useSceneContent()` → `HeroIntro`（标题+简介，`contentKey` 变化时 `copyIn` 淡入上浮；回退默认时不重复动画）与 `HeroStage` alt；`data-scene-key` 标记当前 `presetId ?? sceneId ?? kind`。
- **接入新场景素材的步骤**：
  1. 生成三档 WebP 放到 `public/images/`（建议 16:9；主体别贴边，用于 `object-fit: cover` + 四边溶解遮罩；若画面贴边可调 `hero-stage.module.css` 的 `--edge-mask`）。
  2. 在 `scene-images.ts` 的 `PRESET_IMAGES` / `SCENE_IMAGES` 登记。
  3. （可选）补中英文案并在 `scene-content.ts` 登记 keys。
  4. 运行 `pnpm typecheck && pnpm test && pnpm build`，切换对应预设/场景验证主图、光晕、标题、简介、alt 同步切换。

### 5.4 侧栏模块（混音台右栏）
- `lib/widgets.ts`：`WidgetId = breathing | sleepTimer | flow | notepad | todo`，默认槽位 `[breathing, sleepTimer]`。
- `stores/widgets.ts`：两槽位持久化顺序、拖拽 ghost + 吸附、键盘方向键交换、替换、`reset`。
- 卡片头部：拖拽柄 / 复位图标按钮（`data-reset-button`，`disabled` 时仍可点击复位，title=恢复默认布局）/ 替换按钮。
- 心流计时 `stores/flow-timer.ts`：专注正计时，结束按 `break = max(1, round(focusSeconds × breakPercent / 100))` 折算休息，归零播放 `/sounds/alarm.mp3`。
- 原「番茄钟」已删除（与倒计时重复）；菜单里的 Flowmodoro/Countdown 弹窗仍在，但不属于侧栏模块。

## 6. 后端与部署

- **入口**：`server.mjs` 读取 `astro build` 产物（`dist/server/entry.mjs`）自启 Node 服务；处理 `TZ`/`LOG_LEVEL`/`TRUST_PROXY`/`PORT`/`HOST`、JSON Lines 日志（`server.start`、`http.request`、`auth.*`、`mix.*`）。
- **配置**：`lib/server/config.ts`：`DATA_DIR`（默认 `./data`）、`RAINZEN_DB_PATH`、`ALLOW_REGISTRATION`、`SESSION_TTL_DAYS`、`COOKIE_SECURE`/`SITE_URL`、`BCRYPT_COST`、`MAX_MIXES_PER_USER`、限流参数、`SITE_URL` 等。
- **API**：`POST /api/auth/register|login|logout`、`GET /api/auth/me`、`GET/POST /api/mixes`、`GET/PUT/DELETE /api/mixes/[id]`、`GET /api/health`。
- **Docker**：`Dockerfile` 多阶段（build → runtime）、`docker-compose.yml` / `docker-compose.example.yml`；`.github/workflows/ci.yml`（biome/typecheck/test/build + API 冒烟 + 容器矩阵）；`docker-publish.yml`（push `v*` tag → GHCR 镜像 + 自动 GitHub Release）。
- **冒烟**：`pnpm smoke:api`（`SMOKE_BASE_URL`）；脚本：`brand:assets`（由 `brand/rainzen-icon.jpg` 与 `assets/hero-rainzen-master.webp` 生成图标/主图/og/banner）、`backup`、`migrate:wheesys`、`reset:password`。

## 7. 命令与验证

```bash
pnpm install                 # Node ≥22.12，pnpm 10.18
pnpm dev                     # 本地开发（本机默认 4321）
pnpm build                   # 生产构建（dist/）
pnpm start:prod              # node ./server.mjs（需先 build）
pnpm check                   # biome check .
pnpm typecheck               # astro check
pnpm test                    # vitest run（当前 76 项 / 6 文件）
pnpm smoke:api               # 需启动服务后
pnpm brand:assets            # 重新生成品牌图片资产
```

- 提交前校验顺序：`biome check .` → `astro check` → `vitest run` → `astro build`。CI 亦同。
- 本机注意：全局 PATH 无 `pnpm`，用 `node "C:/Users/TITion/AppData/Local/npm-cache/_npx/befc1f3f601ebb2e/node_modules/pnpm/bin/pnpm.cjs" <cmd>`；`node_modules/.bin/astro` 等可直接运行。
- 开发服务器长时间运行 + 大量文件改动后，Vite HMR 可能出现缓存错乱（表现为 React "Element type is invalid" 假报错或 CSS Modules 失效）：重启 `astro dev` 即可。
- Astro 模板的 scoped `<style>` 不会作用于 React 岛内部节点：岛内样式必须放在对应 `.module.css`（Hero 标题/简介/环境光晕已按此拆分）。

## 8. 本版本（v0.2.0）主要变更

- **整体界面重设计**：顶部标签页（概览/混音台/声景库）、顶栏实时胶囊、无边框主图 + 场景色系光晕、全站玻璃磨砂双主题、底部单一播放条。
- **Hero**：主文案「云舒雨落 / 静谧自成」，纯色 slate-blue 标题（暗 #9db1c9 / 亮 #566f8e），无金色印章；金色 CTA 内嵌 31 柱真实 FFT 频谱胶囊并兼任播放/暂停；`::before` 柔光。
- **混音台重构**：8 经典场景画廊 + 动态声轨 rack + 84 声添加弹窗 + 自动识别预设/场景/自定义/空态 + 恢复场景；6 个多元素预设；侧栏可拖拽/替换模块。
- **场景图文联动基础**：图片、环境光晕、标题、简介、alt 统一经 `scene-images.ts` / `scene-content.ts` 注册表与 `useSceneContent` 解析切换（当前所有场景均回退默认素材，等待后续按场景补图与文案）。
- **深色优化**：暗色金色主按钮/播放圆钮调暗（#d7a24b/#be8a3d/#9e722c），底部播放条独立深墨玻璃 `--dock-glass-*`；播放按钮三角光学居中（`translateX(1px)`，仅空闲态）。
- **清理**：删除 59 个未引用的旧版 Moodist UI 文件及随之孤立的 helper/hook（buttons/categories/sounds/toolbar/toolbox 旧版、旧 app/binary、locale-toggle、shuffle、starter-mixes、special-button、about/footer/source 等）；移除未使用依赖 `react-wrap-balancer`；`brand:assets` 改用去字后的 `assets/hero-rainzen-master.webp`。

## 9. 已知事项 / 下一步建议

1. **按场景补主图与文案**（用户已明确计划）：当前注册表为空，全部回退默认「雨夜书房」主图与「云舒雨落 / 静谧自成」。按 §5.3 步骤逐个场景补素材即可；如不同场景图色调差异大，分别检查 `--hero-ambient-opacity` 光晕与遮罩边缘。
2. **移动端顶栏高度**：≤560px 顶栏为三行（约 144–180px sticky），若觉得占屏可考虑将实时胶囊折叠进二级栏或纵向滚动隐藏。
3. **旧 i18n 词条**：删除旧组件后 i18n 中仍保留部分仅旧弹窗使用的键（如部分 home/menu 文案），不影响构建；若要继续瘦身可做未引用 key 清理（需同时保留 `scenes.ts` 的 nameKey/descriptionKey/tagKeys）。
4. **旧工具箱弹窗**（心流/倒计时/便签/待办/呼吸等）与混音台侧栏模块功能有重叠，后续可评估是否收敛为同一套实现。
5. **PWA 缓存**：`registerType: 'prompt'`，发版后旧客户端会触发 `Reload` 提示；调试样式异常先清 Service Worker / 强刷。

## 10. 关键文件速查

| 想改什么 | 先看哪里 |
|---|---|
| 主题色 / 玻璃 / 金色按钮 | `src/styles/variables/color.css` |
| 顶栏布局/断点 | `src/components/topbar/topbar.astro`、`topbar-actions.*`、`live-pills.*` |
| Hero 标题/简介/场景文案 | `src/components/hero/hero-intro.*`、`src/lib/scene-content.ts`、`src/i18n/{zh-CN,en}.ts` |
| Hero 主图/光晕/切图 | `src/components/hero/hero-stage.*`、`hero-ambient.*`、`src/lib/scene-images.ts` |
| 金色主按钮 + 迷你频谱 | `src/components/hero/hero-actions.*`、`hero-meter.*`、`src/lib/audio-analyser.ts` |
| 混音台 / 声轨 / 场景 | `src/components/mixer/mixer-panel.*`、`track-palette.*`、`src/lib/scenes.ts`、`src/stores/sound.ts` |
| 侧栏模块 | `src/components/mixer/widget-rail.*`、`widgets/*`、`src/stores/{widgets,breathing,flow-timer}.ts` |
| 底部播放条 / 音频引擎 | `src/components/player/player-dock.*`、`audio-engine.tsx` |
| 菜单与弹窗 | `src/components/toolbar/menu/*`、`src/components/modals/*` |
| 后端 / 部署 | `server.mjs`、`src/lib/server/*`、`Dockerfile`、`.github/workflows/*` |
