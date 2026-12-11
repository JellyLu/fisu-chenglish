import { useCallback, useEffect, useRef, useState } from "react";
import { getNextWord } from "../../api/deep-seek";
import { acceptAnswer, difficulties, finishChallenge, isFinished, startChallenge, submitAnswer, type Challenge } from "./challenge";
import { loadGame, saveGame, SaveConflict, type SavedGame } from "./challenge-storage";

type Settings = Partial<Pick<SavedGame["profile"], "difficulty" | "unlocked">>;
type Persist = (challenge?: Challenge, settings?: Settings) => Promise<void>;
type Operation = (game: SavedGame, persist: Persist, signal: AbortSignal) => Promise<void>;

async function checkAnswer(challenge: Challenge, persist: Persist, signal: AbortSignal): Promise<boolean> {
  if (challenge.phase.status !== "checking" || signal.aborted) return true;
  let next: Challenge;
  try {
    const reply = await getNextWord(challenge.phase.word, signal);
    if (signal.aborted) return true;
    const now = Date.now();
    next = reply
      ? acceptAnswer(challenge, reply, now)
      : finishChallenge(challenge, { status: "incorrect", reason: "invalid-word", endedAt: now });
  } catch {
    return false;
  }
  await persist(next);
  return true;
}

export function useChallenge() {
  const [game, setGame] = useState<SavedGame | null>();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const session = useRef<AbortController | null>(null);
  const working = useRef(false);

  const read = useCallback(async (signal: AbortSignal) => {
    try {
      const saved = await loadGame();
      if (!signal.aborted) setGame(saved);
    } catch {
      if (!signal.aborted) {
        setGame(null);
        setNotice("无法读取本地存档，请确认浏览器允许此站点使用存储。");
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    session.current = controller;
    void read(controller.signal);
    return () => {
      controller.abort();
      session.current = null;
    };
  }, [read]);

  const run = useCallback(async (operation: Operation) => {
    const signal = session.current?.signal;
    if (!game || !signal || signal.aborted || working.current) return;
    working.current = true;
    setBusy(true);
    setNotice("");

    let saved = game;
    async function persist(challenge?: Challenge, settings: Settings = {}) {
      if (signal?.aborted) return;
      if (challenge?.phase.status === "won") {
        settings = {
          ...settings,
          unlocked: Math.max(saved.profile.unlocked, Math.min(challenge.difficulty + 1, difficulties.length - 1)),
        };
      }
      saved = await saveGame(saved, settings, challenge);
      if (!signal?.aborted) setGame(saved);
    }

    try {
      await operation(saved, persist, signal);
    } catch (error) {
      if (signal.aborted) return;
      if (error instanceof SaveConflict) {
        setNotice("另一个标签页更新了挑战，已重新读取存档。");
        await read(signal);
      } else {
        setGame(null);
        setNotice("保存挑战时出错，请重新读取存档。");
      }
    } finally {
      working.current = false;
      if (!signal.aborted) setBusy(false);
    }
  }, [game, read]);

  const deadline = game?.current?.phase.status === "playing" ? game.current.phase.deadline : undefined;
  useEffect(() => {
    if (deadline === undefined || busy) return;
    const timeout = window.setTimeout(() => {
      void run(async ({ current }, persist) => {
        if (!current) return;
        const next = submitAnswer(current, "", Date.now());
        if (next !== current) await persist(next);
      });
    }, Math.max(0, deadline - Date.now()));
    return () => window.clearTimeout(timeout);
  }, [busy, deadline, run]);

  function selectDifficulty(difficulty: number) {
    void run(async ({ current, profile }, persist) => {
      if ((!current || isFinished(current)) && difficulty <= profile.unlocked && difficulty !== profile.difficulty) {
        await persist(undefined, { difficulty });
      }
    });
  }

  function start(difficulty: number) {
    void run(async ({ current, profile }, persist) => {
      if ((!current || isFinished(current)) && difficulty <= profile.unlocked) {
        await persist(startChallenge(difficulty, Date.now()), { difficulty });
      }
    });
  }

  async function verify(challenge: Challenge, persist: Persist, signal: AbortSignal) {
    const checked = await checkAnswer(challenge, persist, signal);
    if (!checked && !signal.aborted) setNotice("AI 暂时无法接词，请重试这次出词。");
  }

  function submit(value: string) {
    const now = Date.now();
    void run(async ({ current }, persist, signal) => {
      if (!current) return;
      const next = submitAnswer(current, value, now);
      if (next === current) return;
      await persist(next);
      if (next.phase.status === "checking") await verify(next, persist, signal);
    });
  }

  function retry() {
    void run(async ({ current }, persist, signal) => {
      if (current) await verify(current, persist, signal);
    });
  }

  function abandon() {
    void run(async ({ current }, persist) => {
      if (!current || isFinished(current)) return;
      const now = Date.now();
      const expired = submitAnswer(current, "", now);
      await persist(expired !== current ? expired : finishChallenge(current, { status: "abandoned", endedAt: now }));
    });
  }

  function reload() {
    const signal = session.current?.signal;
    if (!signal) return;
    setNotice("");
    setGame(undefined);
    void read(signal);
  }

  return { game, busy, notice, selectDifficulty, start, submit, retry, abandon, reload };
}
