# le-e 产品页

[访问产品页](https://le-e.w027.workers.dev/) · [终端应用与安装说明](https://github.com/wyf027/personal-lab/tree/main/project/le-e)

静态页面提供题库、分栏拖动、代码编辑和语言切换演示。点击「登录演示」播放 Chrome 与力扣登录页的流程视频，演示取自 macOS 本机扩展开发版，使用真实扩展界面与演示数据。四位码匹配后，本机助手代为点击「允许本次登录」。Chrome 或 macOS 另行弹出的权限请求须本人确认。当前 main 分支的终端仍复用 LeetCode CLI 登录状态。F3 展示测试用例，F4 确认后展示模拟评测结果。示例只存放在当前标签页的内存中，不运行用户代码，不接入力扣账号。安装区从本仓库的 main 分支获取终端应用。

## 本地预览

```sh
corepack pnpm install --frozen-lockfile
corepack pnpm build
python3 -m http.server 51628 --directory dist
```

打开 [本地预览](http://localhost:51628/)。修改样式时编辑 `input.css`，构建会生成 `styles.css` 和像素风景 SVG，并将公开文件复制到 `dist/`。

## Cloudflare Workers

在已授权的 Cloudflare 账户下，从本目录构建并部署静态资源。

```sh
corepack pnpm build
npx wrangler deploy --config wrangler.jsonc
```

项目名为 `le-e`。发布前确认账户有权管理目标 Worker，且仅发布 `dist/` 中的静态文件。
