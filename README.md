# Festive Card Studio

可定制动效节日电子贺卡与 9:16 短视频展示模板工作室（首发圣诞/平安夜 MVP，支持后续扩展至元旦、春节、情人节、生日）。

## 规划与参考文档

- 项目计划：[docs/christmas-ecard-video-plan.md](./docs/christmas-ecard-video-plan.md)
- 动画库与视觉特效参考收藏：[docs/animation-libraries.md](./docs/animation-libraries.md)

## 本地运行

```bash
npm install
npm run dev
```

## 访问与定制参数

- 默认演示贺卡（顶部横向滑动栏支持一键切换 **10 套模板**，含 **7 套 3D 粒子树挂照版**）：`http://localhost:5173/`
- 指定模板直达（`?tpl=`，前 3 套为主打展示模板）：
  - `cyber-holo-tree`：赛博霓虹粒子树（全息能量环 + 脉冲冲击波 + 挂照放大）
  - `holo-collectible`：3D 镭射烫金藏卡（纯 CSS 3D 陀螺仪反光 + 双面翻转）
  - `fireworks-cinema`：璀璨烟花夜空（fireworks-js 物理烟花 + 电影感玻璃信笺）
  - `stardust-tree`：3D 星尘粒子树（粒子聚散星海 + 挂照）
  - `crystal-snowglobe`：3D 水晶雪花球（玻璃穹顶 + 摇一摇暴雪 + 挂照放大）
  - `aurora-pine`：极光粒子圣诞树（3D GLSL 极光幕布 + 挂照环）
  - `sakura-rose-tree`：鎏金玫瑰雪树（浪漫玫瑰粉金 + 花瓣星雨 + 挂照）
  - `galaxy-vortex-tree`：银河漩涡烟花树（1600 星辰银河 + 3D 空间烟花 + 挂照）
  - `gingerbread-lantern-tree`：暖冬星灯许愿树（22 盏升空许愿灯 + 挂照）
  - `felt-diorama`：经典毛毡暖光（原版）
- 指定内置圣诞配乐（`?bgm=`）：`we-wish` / `jingle-bells` / `silent-night` / `carol-of-bells` / `o-christmas-tree` / `deck-the-halls` / `auld-lang-syne`
- 读取独立订单配置：`http://localhost:5173/?o=demo`（对应 `public/orders/demo.json`）
- 读取短参配置：`http://localhost:5173/?c=<base64url>`
- 创作者定制面板（含模板/节日/7首配乐/多张挂件照片配置）：`http://localhost:5173/?studio=1`
- 录屏自动播放模式：`http://localhost:5173/?autoplay=1&tpl=cyber-holo-tree`

## 自动录制展示短视频（Playwright + FFmpeg）

一键自动录屏并合成 **9:16 竖屏高清样片（小红书 / 视频号）** 与 **16:9 横屏展示样片（X / YouTube）**，自动叠加前 3 秒标题钩子、引导字幕与圣诞音乐盒配乐（输出在 `renders/` 目录）：

```bash
# 录制前 3 套主打模板（赛博树 -> 镭射卡 -> 烟花夜）点击切换连播展示视频
npm run record:showcase

# 录制单个模板的纯享自动演示视频（支持自定义 BGM）
npm run record:single -- --tpl cyber-holo-tree
npm run record:single -- --tpl holo-collectible --bgm /path/to/bgm.mp3
```

## 命令行快速生成买家订单

```bash
npm run create-order -- --id xmas-001 --to "小鹿" --from "阿宇" --message "愿你在这个圣诞节，快乐与平安常伴"
```
