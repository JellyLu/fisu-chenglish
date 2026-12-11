# Chenglish

需要 Node.js 22.12+ 和 pnpm 12.29.0。

1. 运行 `pnpm install --frozen-lockfile`。
2. 将 `.env.example` 复制为 `.env`，在 `SANDBASE_API_KEY` 中填入 SandBase API Key。单词接龙使用 `deepseek/deepseek-v4.1-flash:free`，受 SandBase 免费额度限制。
3. 运行 `pnpm dev` 启动开发服务。访问 `http://localhost:3000/` 进入单词接龙，大运英语句子页位于 `http://localhost:3000/sentences`。

部署到 Vercel 时，`vercel.json` 配置 pnpm 构建和 `build` 输出目录，`/api/word-chain/next` 由 Vercel Function 提供。在项目的 Environment Variables 中设置 `SANDBASE_API_KEY`，选择需要启用单词接龙的环境，保存后重新部署。

自行运行 Node 服务时，先运行 `pnpm build`，再用 `pnpm start`。服务同时提供构建产物和同源的 `/api/word-chain/next`。默认监听 `127.0.0.1:3000`，可通过 `HOST` 和 `PORT` 调整。

密钥只由服务端读取。曾经写入 Git 历史的密钥应在 DeepSeek 控制台撤销，避免继续使用。
