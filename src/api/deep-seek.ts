export async function getNextWord(word: string): Promise<string> {
  const response = await fetch("/api/word-chain/next", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ word: word.trim() }),
  });

  if (!response.ok) {
    throw new Error("Failed to fetch the next word.");
  }

  const { nextWord } = await response.json();
  return nextWord;
}
