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

- 默认演示贺卡：`http://localhost:5173/`
- 读取独立订单配置：`http://localhost:5173/?o=demo`（对应 `public/orders/demo.json`）
- 读取短参配置：`http://localhost:5173/?c=<base64url>`
- 创作者定制面板（仅内部生成订单链接使用）：`http://localhost:5173/?studio=1`
- 录屏自动播放模式（供后续 Playwright / Remotion 9:16 模板录制）：`http://localhost:5173/?autoplay=1`

## 命令行快速生成买家订单

```bash
npm run create-order -- --id xmas-001 --to "小鹿" --from "阿宇" --message "愿你在这个圣诞节，快乐与平安常伴"
```
