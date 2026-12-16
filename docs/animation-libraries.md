# 电子贺卡动画库与视觉特效参考收藏

> 整理日期：2026-12-16
> 用途：`festive-card-studio` 多主题动效电子贺卡改造选型参考（兼顾 **9:16 短视频出片** 与 **微信内置浏览器流畅打开**）

---

## 一、优先收藏（本次改造首选）

### 1. canvas-confetti（超轻量礼花喷射）⭐
- **GitHub**：https://github.com/catdad/canvas-confetti
- **在线演示**：https://catdad.github.io/canvas-confetti/
- **安装**：`npm i canvas-confetti && npm i -D @types/canvas-confetti`
- **特点**：体积极轻、零重度依赖、Canvas 2D 原生渲染，移动端和微信内置浏览器非常丝滑。
- **适用场景**：
  - 点击拆信封 / 开箱解锁 BGM 那一瞬间的礼花爆发；
  - 节日主题自定义配色与形状（支持彩纸、星星、Emoji/自定义 Path）；
  - 配合点击交互随时触发“再放一次礼花”。

### 2. fireworks-js（轻量高帧率逼真烟花）⭐
- **GitHub**：https://github.com/crashmax-dev/fireworks-js
- **在线演示**：https://fireworks.js.org/
- **安装**：`npm i fireworks-js`（React 封装：`npm i @fireworks-js/react`）
- **特点**：参数丰富（拖尾、重力、爆炸粒子数、音效开关、颜色区间），开箱即用、帧率高。
- **适用场景**：
  - 跨年、元旦、春节、生日等主题的夜空氛围层与高潮瞬间；
  - 短视频前 3 秒吸睛开场与结尾升华。

### 3. 圣诞 / 3D 粒子圣诞树 / 冬季氛围（均附可直接打开的线上案例）⭐

| 名称 | 效果亮点 | 完整 GitHub 地址 | 线上实时案例 |
|---|---|---|---|
| **Christmas-tree (gzhang33)** | React + R3F 呼吸感 3D 粒子圣诞树，点击/交互可将粒子炸散成**漂浮回忆照片星海**，非常适合和拍立得贺卡结合 | https://github.com/gzhang33/Christmas-tree | https://christmas-tree-nu.vercel.app |
| **christmas-tree-3d (Lone3m-tech)** | 3D 粒子圣诞树交互体验（自带国内直连演示） | https://github.com/Lone3m-tech/christmas-tree-3d | 国内：https://simplemkt.cn/zh/lab/christmas-tree-3d/<br>海外：https://simplemkt.cc/en/lab/christmas-tree-3d/ |
| **christmas-threejs (ektogamat)** | Three.js + R3F + 高斯泼溅 + 自定义 Shader 沉浸式圣诞雪景 | https://github.com/ektogamat/christmas-threejs | https://threejs-christmas.vercel.app/ |
| **snow-globe (vcruz305)** | 纯代码生成的 3D 圣诞水晶雪花球（微缩发光小屋、圣诞老人雪橇、GPU 漩涡飘雪），零外部贴图资产 | https://github.com/vcruz305/snow-globe | https://vcruz305.github.io/snow-globe/ |
| **react-weather-effects** | React + Three.js 3D 飘雪/暴风雪粒子场景（可调风雪强度） | https://github.com/rauschermate/react-weather-effects | https://react-weather-effects.vercel.app/ |
| **react-snowfall** | 极轻 React Canvas 飘雪组件，支持自定义雪花图案/颜色/风速，微信端极省性能 | https://github.com/cahilfoley/react-snowfall | https://cahilfoley.github.io/react-snowfall/ |
| **magic-snowflakes** | 零依赖多造型雪花飘落动画，配置简单、移动端流畅 | https://github.com/hcodes/snowflakes | https://hcodes.github.io/snowflakes/ |

---

## 二、重点候选（高颜值组件 / 3D 藏卡 / 动漫角色 / 3D 粒子）

| 名称 | 定位与亮点 | 完整 GitHub 地址 | 实时演示 / 官网 |
|---|---|---|---|
| **React Bits** | React 炫酷动效组件集（极光/星云背景、闪耀卡片、拆分入场文字、光晕交互），可在线调参并直接复制代码 | https://github.com/DavidHDev/react-bits | https://reactbits.dev/ |
| **pokemon-cards-css** | 纯 CSS 3D 透视 + 全息镭射/闪粉/烫金反光 + 手机陀螺仪联动，零 WebGL 负担，微信秒开 | https://github.com/simeydotme/pokemon-cards-css<br>React 封装：https://github.com/JeFaisLeCafe/react-pokemon-card-effect | https://poke-holo.simey.me/ |
| **Rive** | 可交互动漫/矢量角色状态机（角色视线跟随、点击信封/蛋糕 Q 弹开箱），体积极小 | https://github.com/rive-app/rive-react | https://rive.app/community |
| **three.quarks** | Three.js 专业级 3D 粒子 VFX 引擎（魔法星尘、光轨、爆裂粒子、烟花光束） | https://github.com/Alchemist0823/three.quarks | https://alchemist0823.github.io/three.quarks/<br>官网：https://quarks.space/ |

---

## 三、完整分类参考库

### 1. 粒子 / 粒子变形 / 节日 3D 场景
| 名称 | 说明 | 完整 GitHub 地址 | 实时演示 |
|---|---|---|---|
| **tsParticles** | 粒子全家桶（飘雪、烟花、彩纸、爱心、星光连线），支持 JSON 在线配置 | https://github.com/tsparticles/tsparticles | https://particles.js.org/ |
| **Heart-Text-Morph** | 4 万粒子在 3D 爱心与自定义文字间平滑变形，支持鼠标斥力 | https://github.com/AmmarBinYasir-1/Heart-Text-Morph | 见仓库说明 |
| **Three.js Point Cloud Morphing** | Three.js + GSAP 点云粒子在多形状与星空炸裂间平滑过渡 | https://github.com/Kshitij978/Three.js-Point-cloud-morphing-effect | 见仓库说明 |
| **Christmas-tree (R3F)** | R3F + Drei 粒子汇聚成树、飘雪、霓虹祝福语与照片挂件参考 | https://github.com/gzhang33/Christmas-tree | 见仓库说明 |
| **Merry Three.js Christmas** | R3F 节日 3D 贺卡与 Shader 场景参考 | https://github.com/wass08/r3f-christmas-card-experience | https://threejs-christmas.vercel.app/ |
| **React Weather Effects** | React + Three.js 3D 飘雪与天气粒子系统 | https://github.com/rauschermate/react-weather-effects | https://react-weather-effects.vercel.app/ |

### 2. 3D 卡片质感与空间交互
| 名称 | 说明 | 完整 GitHub 地址 | 实时演示 |
|---|---|---|---|
| **card-foil** | ~3KB 轻量全息烫金/银河/蚀刻卡片浮层，自带 React `FoilOverlay` | https://github.com/sawyerWeld/card-foil | 见仓库说明 |
| **React Three Fiber 示例库** | 官方 3D 空间卡片与交互示例合集 | https://github.com/pmndrs/react-three-fiber | https://r3f.docs.pmnd.rs/getting-started/examples |
| **3D-book-** | React + Three.js 3D 翻页立体书贺卡参考 | https://github.com/qhoncheh/3D-book- | 见仓库说明 |
| **3D-id-card** | R3F + Rapier 物理挂绳 3D 交互卡片（可拖拽晃动） | https://github.com/Anik2812/3D-id-card | 见仓库说明 |

### 3. 动漫 / 卡点时间轴 / 物理动效
| 名称 | 说明 | 完整 GitHub 地址 | 实时演示 |
|---|---|---|---|
| **Lottie** | 海量现成 AE 导出 JSON 矢量/卡通/节日动效素材，即插即用 | https://github.com/airbnb/lottie-web<br>React：https://github.com/LottieFiles/lottie-react | https://lottiefiles.com/ |
| **Anime.js v4** | 轻量时间轴与卡点编排（文字逐字波浪、SVG 描边、错峰入场） | https://github.com/juliangarnier/anime | https://animejs.com/ |
| **Motion (Framer Motion)** | React 弹簧物理动效（信封开合、拍立得照片弹出、3D 翻转） | https://github.com/framer/motion | https://motion.dev/ |

### 4. 高级感 3D / Shader 氛围背景
| 名称 | 说明 | 完整 GitHub 地址 | 实时演示 |
|---|---|---|---|
| **ShaderGradient** | 高级感 3D 流体渐变 Shader 背景，可在线调色导出 React 组件 | https://github.com/ruucm/shadergradient | https://shadergradient.co/ |
| **Vanta.js** | 经典 3D WebGL 氛围背景（雾气、星环、飞鸟、光波），支持实时调参 | https://github.com/tengbao/vanta | https://www.vantajs.com/ |

---

## 四、接入 `festive-card-studio` 的选型注意点

1. **按主题按需加载**：优先用轻量 Canvas 2D（`canvas-confetti`、`fireworks-js`）+ 纯 CSS 3D（全息镭射/视差）+ React 物理动效（`motion`）打底，保证微信内置浏览器首屏秒开；引入 Three.js / WebGL 效果时走动态 `import()` 按主题懒加载。
2. **性能降级**：检测 `prefers-reduced-motion` 与低端机帧率，动态下调粒子数量与渲染 DPR。
3. **录屏模式兼容**：所有开箱礼花、烟花节奏需同时支持手动点击触发和 `?autoplay=1` 自动卡点播放，方便后续 Playwright / Remotion 自动合成 9:16 展示视频。

---

## 五、圣诞配乐与开源音频资源（GitHub + 免版权音频源）

> GitHub 仓库多托管音效面板代码、乐谱/音符数组或轻量素材；实际商用高音质 MP3 可放进本仓 `public/audio/` 或配置 `bgmUrl`，同时本仓 [src/audio/festiveSynth.ts](../src/audio/festiveSynth.ts) 已内置 **7 首经典圣诞/跨年多音色八音盒配乐**（零外链、微信秒播）。

| 资源 | 说明 | 链接 |
|---|---|---|
| **christmas-soundboard** | 开源离线圣诞音效/颂歌 Web 音效板（300+ 节日音效与铃声） | https://github.com/mayerwin/christmas-soundboard |
| **arduino_christmas_music** | 数十首经典圣诞曲目旋律频率与节拍数组参考 | https://github.com/jwolle1/arduino_christmas_music |
| **Christmas-Songs** | 公版圣诞颂歌乐谱与和弦集（ChordPro 格式） | https://github.com/pathawks/Christmas-Songs |
| **Incompetech (Kevin MacLeod)** | 知名 CC 许可免费节日/圣诞背景音乐 MP3 | https://incompetech.com/ |
| **Freesound / Wikimedia Commons** | 开源与公版圣诞管弦乐、八音盒与雪橇铃声素材库 | https://freesound.org/ · https://commons.wikimedia.org/ |
