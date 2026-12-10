# Chenglish

需要 Node.js 22+ 和 pnpm 10.34.9。

1. 运行 `pnpm install --frozen-lockfile`。
2. 将 `.env.example` 复制为 `.env`，在 `DEEPSEEK_API_KEY` 中填入新密钥。部署环境也可以直接设置同名环境变量。
3. 运行 `pnpm dev` 启动开发服务。单词接龙页面位于 `http://localhost:3000/#/word-chain`。

生产环境先运行 `pnpm build`，再用 `pnpm start` 启动 Node 服务。服务同时提供构建产物和同源的 `/api/word-chain/next`，只上传静态文件时需将该接口转发到 Node 服务。默认监听 `127.0.0.1:3000`，可通过 `HOST` 和 `PORT` 调整。

密钥只由服务端读取。曾经写入 Git 历史的密钥应在 DeepSeek 控制台撤销，避免继续使用。
