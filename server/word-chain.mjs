import { createDeepSeek } from "@ai-sdk/deepseek";
import { APICallError, generateText } from "ai";
import express from "express";
import { rateLimit } from "express-rate-limit";

export const wordChainApiPath = "/api/word-chain";

export function createWordChainApi(apiKey) {
  const api = express();
  api.disable("x-powered-by");
  const deepseek = apiKey?.trim() ? createDeepSeek({ apiKey: apiKey.trim() }) : null;

  api.use((_request, response, next) => {
    response.set("Cache-Control", "no-store");
    next();
  });

  api.post(
    "/next",
    rateLimit({ windowMs: 60_000, limit: 30, message: { error: "Too many requests." } }),
    express.json({ limit: "1kb", inflate: false }),
    async (request, response) => {
      const word = request.body?.word;
      if (typeof word !== "string" || word.length > 64 || !/^[a-z]+(?:[-'][a-z]+)*$/i.test(word)) {
        return response.status(400).json({ error: "Enter a single English word." });
      }

      if (!deepseek) {
        return response.status(503).json({ error: "The word chain service is not configured." });
      }

      let upstreamStatus;
      try {
        const result = await generateText({
          model: deepseek("deepseek-flash"),
          instructions: "Play English word chain. Return one English word starting with the last letter of the given word. Return only the word.",
          prompt: word,
          providerOptions: {
            deepseek: { thinking: { type: "disabled" } },
          },
          maxOutputTokens: 24,
          maxRetries: 0,
          abortSignal: AbortSignal.timeout(10_000),
        });
        const nextWord = result.text.trim();
        if (nextWord) return response.json({ nextWord });
        console.error("DeepSeek returned no text.", { finishReason: result.finishReason });
      } catch (error) {
        upstreamStatus = APICallError.isInstance(error) ? error.statusCode : undefined;
        console.error("DeepSeek request failed.", {
          upstreamStatus,
          errorType: error instanceof Error ? error.name : "UnknownError",
        });
      }

      return response.status(502).json({ error: "Failed to fetch the next word.", upstreamStatus });
    },
  );

  api.use((error, _request, response, _next) => {
    const status = [400, 413, 415].includes(error.status) ? error.status : 500;
    response.status(status).json({ error: "Unable to process the word chain request." });
  });

  return api;
}
