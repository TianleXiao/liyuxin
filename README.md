# liyuxin

生日站 · https://liyuxin.pages.dev

## 怎么改（不用懂代码）

1. 打开 <https://liyuxin.pages.dev/?edit>
2. 页面右下角出现一支铅笔 ✎，点它进入编辑模式
3. 直接点页面上任何文字改字，点色块换配色，点「＋照片」上传图片
4. 「存草稿」只存在你这台设备上；「发布上线」才会真的改网站
5. 发布后约 30 秒生效，刷新页面就能看到

编辑口令：`yuxin-birthday-2026`

想从头来过 → 点「还原」。

## 结构

| 文件 | 作用 |
|---|---|
| `index.html` | 页面骨架，`data-c` 标出可编辑字段 |
| `style.css` | 全部样式与主题变量 |
| `app.js` | 首屏粒子（采样名字字形 → 点阵） |
| `site.js` | 读取 content.json、渲染、编辑器 |
| `content.json` | 页面全部文案与配色，编辑器写的就是它 |
| `functions/api/save.js` | 发布接口，提交 content.json 到本仓库 |

## 部署

Cloudflare Pages，Git 集成 main 分支，push 即自动部署。
`functions/` 目录自动编译为 Pages Functions。

环境变量（已配置）：`GH_TOKEN`（提交用）、`EDIT_KEY`（编辑口令）。
