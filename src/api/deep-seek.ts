type WordChainResponse = {
  nextWord: string;
  wordTranslation: string;
  nextWordTranslation: string;
};

export async function getNextWord(word: string, signal: AbortSignal): Promise<WordChainResponse | null> {
  const response = await fetch("/api/word-chain/next", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ word, validateWord: true }),
    signal,
  });

  if (response.status === 422 && (await response.json())?.code === "invalid_word") return null;

  if (!response.ok) {
    throw new Error("Failed to fetch the next word.");
  }

  const result: Partial<WordChainResponse> | null = await response.json();
  const { nextWord, wordTranslation, nextWordTranslation } = result ?? {};
  if (
    typeof nextWord !== "string" ||
    typeof wordTranslation !== "string" ||
    typeof nextWordTranslation !== "string"
  ) {
    throw new Error("Invalid word chain response.");
  }
  return { nextWord, wordTranslation, nextWordTranslation };
}
