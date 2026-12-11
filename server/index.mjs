import { loadEnvFile } from "node:process";
import { fileURLToPath } from "node:url";
import express from "express";
import { createWordChainApi, wordChainApiPath } from "./word-chain.mjs";

try {
  loadEnvFile();
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}

const app = express();
const buildDir = fileURLToPath(new URL("../build/", import.meta.url));
app.disable("x-powered-by");
app.use(wordChainApiPath, createWordChainApi(process.env.SANDBASE_API_KEY));
app.use(express.static(buildDir));
app.get(["/word-chain", "/sentences"], (_request, response) => {
  response.sendFile("index.html", { root: buildDir });
});

const host = process.env.HOST || "127.0.0.1";
const port = Number(process.env.PORT || 3000);
app.listen(port, host, () => {
  console.log(`Chenglish is listening on ${host}:${port}`);
});
