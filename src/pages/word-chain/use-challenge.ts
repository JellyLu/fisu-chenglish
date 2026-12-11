import { useCallback, useEffect, useRef, useState } from "react";
import { getNextWord } from "../../api/deep-seek";
import { abandonChallenge, acceptAnswer, finishChallenge, isFinished, startChallenge, submitAnswer, type Challenge } from "./challenge";
import { noteDeparture, restoreGame, settleDeparture, trackActiveChallenge } from "./challenge-departure";
import { saveGame, SaveConflict, type SavedGame } from "./challenge-storage";

type Persist = (challenge?: Challenge, difficulty?: number) => Promise<void>;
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
      const saved = await restoreGame();
      if (!signal.aborted) setGame(saved);
    } catch {
      if (!signal.aborted) {
        setGame(null);
        setNotice("无法读取本地存档，请确认浏览器允许此站点使用存储。");
      }
    }
  }, []);

  useEffect(() => {
    function beginSession() {
      session.current?.abort();
      const controller = new AbortController();
      session.current = controller;
      void read(controller.signal);
    }
    function restorePage(event: PageTransitionEvent) {
      if (!event.persisted) return;
      setGame(undefined);
      setBusy(false);
      setNotice("");
      beginSession();
    }
    beginSession();
    window.addEventListener("pageshow", restorePage);
    return () => {
      window.removeEventListener("pageshow", restorePage);
      session.current?.abort();
      session.current = null;
    };
  }, [read]);

  useEffect(() => {
    if (!game?.current || isFinished(game.current)) return;
    const saved = game;
    const { current } = game;
    trackActiveChallenge(current.id);
    function confirmDeparture(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = true;
    }
    function leavePage() {
      const departure = noteDeparture(current);
      session.current?.abort();
      void settleDeparture(saved, departure).catch(() => {
        // The next visit can use the departure timestamp if the write is interrupted.
      });
    }
    window.addEventListener("beforeunload", confirmDeparture);
    window.addEventListener("pagehide", leavePage);
    return () => {
      window.removeEventListener("beforeunload", confirmDeparture);
      window.removeEventListener("pagehide", leavePage);
    };
  }, [game]);

  const run = useCallback(async (operation: Operation) => {
    const signal = session.current?.signal;
    if (!game || !signal || signal.aborted || working.current) return;
    working.current = true;
    setBusy(true);
    setNotice("");

    let saved = game;
    async function persist(challenge?: Challenge, difficulty?: number) {
      if (signal?.aborted) return;
      saved = await saveGame(saved, challenge, difficulty);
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
      if ((!current || isFinished(current)) && difficulty !== profile.difficulty) {
        await persist(undefined, difficulty);
      }
    });
  }

  function start() {
    void run(async ({ current, profile }, persist) => {
      if (!current || isFinished(current)) {
        await persist(startChallenge(profile.difficulty, Date.now()));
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
      await persist(abandonChallenge(current, Date.now()));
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
