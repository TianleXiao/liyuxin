# LI YUXIN

一份生日礼物。理工科风格的个人纪念站，纯手写 HTML / CSS / JS，零依赖，零构建。

## 结构

```
index.html   页面结构
style.css    视觉系统（深空底 + 细网格 + 等宽字体 + 单一强调色）
app.js       粒子名字场、时钟、滚动揭示、数字滚动
```

## 视觉语言

- 底色 `#08090B`，强调色 `#5BE0C8`（青）/ `#8B9CFF`（紫）
- 全域等宽字体做标签、编号、时间戳，正文用系统无衬线
- 88px 网格，向中心径向淡出
- 首屏名字由 canvas 采样文字像素生成 ~6000 个粒子，`lighter` 混合叠加出辉光，鼠标推开，点击爆散

## 本地预览

```bash
# 任意静态服务器均可
npx serve .
# 或
python -m http.server 8080
```

## 部署

Cloudflare Pages，Git 集成，无构建步骤（仓库根目录即产物）。

- Build command: *(留空)*
- Build output directory: *(留空)*
- 生产分支：`main`

## 无障碍与降级

- `<h1>` 保留可读文本，粒子层 `aria-hidden`
- `prefers-reduced-motion` 下关闭动画，一次性静态绘制
- 滚动揭示用 `IntersectionObserver`，不支持时直接显示
