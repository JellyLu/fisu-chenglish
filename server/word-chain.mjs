import { createDeepSeek } from "@ai-sdk/deepseek";
import { APICallError, generateText, Output } from "ai";
import express from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";

export const wordChainApiPath = "/api/word-chain";

const chineseTranslation = z.string().trim().max(80).regex(/\p{Script=Han}/u);
const wordChainResult = z.object({
  nextWord: z.string().trim().min(1).max(64),
  wordTranslation: chineseTranslation,
  nextWordTranslation: chineseTranslation,
});
const invalidWordResult = z.object({ valid: z.literal(false) });

/** @param {string | undefined} apiKey */
export function createWordChainApi(apiKey) {
  const api = express();
  api.disable("x-powered-by");
  const key = apiKey?.trim();
  const sandbase = key ? createDeepSeek({ apiKey: key, baseURL: "https://api.sandbase.ai/v1" }) : null;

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
      const validateWord = request.body?.validateWord === true;
      if (typeof word !== "string" || word.length > 64 || !/^[a-z]+(?:[-'][a-z]+)*$/i.test(word)) {
        return response.status(400).json({ error: "Enter a single English word." });
      }

      if (!sandbase) {
        return response.status(503).json({ error: "The word chain service is not configured." });
      }

      let upstreamStatus;
      try {
        const result = await generateText({
          model: sandbase("deepseek/deepseek-v4.1-flash:free"),
          instructions: [
            "Play English word chain. Return a JSON object with keys nextWord, wordTranslation, and nextWordTranslation.",
            ...(validateWord ? [
              'Check that the input is a real English word, including standard inflections. For a typo, a made-up word, or a proper name, return only {"valid":false}.',
            ] : []),
            "nextWord must be one English word starting with the last letter of the user's word.",
            "wordTranslation is the Simplified Chinese meaning of the user's word.",
            "nextWordTranslation is the Simplified Chinese meaning of nextWord.",
            "Give one short, common meaning for each word, without examples or notes.",
          ].join(" "),
          prompt: word,
          output: Output.json(),
          providerOptions: {
            deepseek: { thinking: { type: "disabled" } },
          },
          maxOutputTokens: 128,
          maxRetries: 0,
          abortSignal: AbortSignal.timeout(10_000),
        });
        const output = result.output;
        if (validateWord && invalidWordResult.safeParse(output).success) {
          return response.status(422).json({ code: "invalid_word" });
        }
        const turn = wordChainResult.safeParse(output);
        if (turn.success) return response.json(turn.data);
        console.error("SandBase returned an invalid word chain result.", { finishReason: result.finishReason });
      } catch (error) {
        upstreamStatus = APICallError.isInstance(error) ? error.statusCode : undefined;
        console.error("SandBase request failed.", {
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
