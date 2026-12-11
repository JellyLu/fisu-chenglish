export const difficulties = [
  { label: "简单", seconds: 30 },
  { label: "中等", seconds: 15 },
  { label: "难", seconds: 8 },
  { label: "极难", seconds: 3 },
] as const;

export const englishWord = /^[a-z]+(?:[-'][a-z]+)*$/;

type ChainWord = {
  source: "seed" | "player" | "ai";
  word: string;
  translation?: string;
};

type IncorrectReason = "wrong-letter" | "invalid-word";

type Finished =
  | { status: "won" | "timeout" | "abandoned"; endedAt: number }
  | { status: "incorrect"; reason: IncorrectReason; endedAt: number };

export type Challenge = {
  id: string;
  difficulty: number;
  startedAt: number;
  words: ChainWord[];
  phase:
    | { status: "playing"; deadline: number }
    | { status: "checking"; word: string }
    | Finished;
};

const seedWords = [
  { word: "apple", translation: "苹果" },
  { word: "water", translation: "水" },
  { word: "train", translation: "火车" },
  { word: "song", translation: "歌曲" },
  { word: "plant", translation: "植物" },
  { word: "book", translation: "书" },
];

function openRound(difficulty: number, now: number): Challenge["phase"] {
  return { status: "playing", deadline: now + difficulties[difficulty].seconds * 1000 };
}

export function startChallenge(difficulty: number, now: number): Challenge {
  return {
    id: crypto.randomUUID(),
    difficulty,
    startedAt: now,
    words: [{ source: "seed", ...seedWords[Math.floor(Math.random() * seedWords.length)] }],
    phase: openRound(difficulty, now),
  };
}

export function getPrompt(challenge: Challenge) {
  const prompt = challenge.words.findLast(entry => entry.source !== "player") ?? challenge.words[0];
  return { ...prompt, nextLetter: prompt.word.slice(-1) };
}

export function correctAnswerCount(challenge: Challenge) {
  return challenge.words.filter(entry => entry.source === "player" && entry.translation).length;
}

export function isFinished(challenge: Challenge) {
  return "endedAt" in challenge.phase;
}

export function finishChallenge(challenge: Challenge, phase: Finished): Challenge {
  const { words } = challenge;
  if (challenge.phase.status === "checking") {
    return { ...challenge, words: [...words, { source: "player", word: challenge.phase.word }], phase };
  }
  return { ...challenge, phase };
}

export function submitAnswer(challenge: Challenge, value: string, now: number): Challenge {
  if (challenge.phase.status !== "playing") return challenge;
  if (now >= challenge.phase.deadline) {
    return finishChallenge(challenge, { status: "timeout", endedAt: challenge.phase.deadline });
  }
  const word = value.trim().toLowerCase();
  if (!word) return challenge;
  const candidate: Challenge = { ...challenge, phase: { status: "checking", word } };
  if (word.length > 64 || !englishWord.test(word)) {
    return finishChallenge(candidate, { status: "incorrect", reason: "invalid-word", endedAt: now });
  }
  if (!word.startsWith(getPrompt(challenge).nextLetter)) {
    return finishChallenge(candidate, { status: "incorrect", reason: "wrong-letter", endedAt: now });
  }
  return candidate;
}

export function abandonChallenge(challenge: Challenge, now: number): Challenge {
  if (isFinished(challenge)) return challenge;
  const expired = submitAnswer(challenge, "", now);
  return expired !== challenge ? expired : finishChallenge(challenge, { status: "abandoned", endedAt: now });
}

export function acceptAnswer(
  challenge: Challenge,
  reply: { nextWord: string; wordTranslation: string; nextWordTranslation: string },
  now: number,
): Challenge {
  if (challenge.phase.status !== "checking") return challenge;
  const word = challenge.phase.word;
  const nextWord = reply.nextWord.trim().toLowerCase();
  if (!englishWord.test(nextWord) || !nextWord.startsWith(word.slice(-1))) {
    throw new Error("AI reply does not follow the chain.");
  }
  return {
    ...challenge,
    words: [
      ...challenge.words,
      { source: "player", word, translation: reply.wordTranslation },
      { source: "ai", word: nextWord, translation: reply.nextWordTranslation },
    ],
    phase: openRound(challenge.difficulty, now),
  };
}

export const resultLabels = {
  won: "挑战完成",
  timeout: "时间到啦",
  incorrect: "这次没接上",
  abandoned: "已退出挑战",
} satisfies Record<Finished["status"], string>;
