import express from "express";
import { createWordChainApi, wordChainApiPath } from "../../server/word-chain.mjs";

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(wordChainApiPath, createWordChainApi(process.env.SANDBASE_API_KEY));

export default app;
