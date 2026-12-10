import { defineConfig, loadEnv, type ViteDevServer } from "vite";
import react from "@vitejs/plugin-react-swc";
import legacy from "@vitejs/plugin-legacy";
import pxtorem from "postcss-pxtorem";
import { createWordChainApi, wordChainApiPath } from "./server/word-chain.mjs";

const mountWordChainApi = ({ config, middlewares }: Pick<ViteDevServer, "config" | "middlewares">) => {
  const { DEEPSEEK_API_KEY } = loadEnv(config.mode, config.root, "DEEPSEEK_API_KEY");
  middlewares.use(wordChainApiPath, createWordChainApi(DEEPSEEK_API_KEY));
};

const getBaseURL = () => {
    return "/";
};

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    {
      name: "word-chain-api",
      configureServer: mountWordChainApi,
      configurePreviewServer: mountWordChainApi,
    },
    react(),
    legacy({
      targets: [">0.2%", "not dead", "not op_mini all"],
    }),
  ],
  base: getBaseURL(),
  server: {
    port: 3000,
  },
  build: {
    outDir: "build",
    chunkSizeWarningLimit: 4096,
    rollupOptions: {
      onwarn: ({ message }) => {
        if (/Use of `eval` .* is strongly discouraged/.test(message)) {
          return;
        }
      },
    },
  },
  css: {
    postcss: {
      plugins: [
        pxtorem({
          rootValue: 37.5,
          unitPrecision: 5,
          propList: ["*"],
        }),
      ],
    },
  },
});
