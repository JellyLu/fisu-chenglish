export async function getNextWord(word: string, signal: AbortSignal): Promise<string> {
  const response = await fetch("/api/word-chain/next", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ word: word.trim() }),
    signal,
  });

  if (!response.ok) {
    throw new Error("Failed to fetch the next word.");
  }

  const { nextWord } = await response.json();
  if (typeof nextWord !== "string") {
    throw new Error("Invalid word chain response.");
  }
  return nextWord;
}
