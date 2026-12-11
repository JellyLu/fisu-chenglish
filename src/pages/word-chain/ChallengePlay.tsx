import { useEffect, useRef, useState, type SubmitEvent } from "react";
import { completedRounds, difficulties, getPrompt, resultLabels, type Challenge } from "./challenge";
import gameStyles from "./challenge.module.css";
import { GameIcon } from "./GameIcon";
import styles from "./index.module.css";

type PlayProps = {
  challenge?: Challenge;
  difficulty: number;
  busy: boolean;
  onDifficultyChange: (difficulty: number) => void;
  onStart: () => void;
  onSubmit: (word: string) => void;
  onRetry: () => void;
  onAbandon: () => void;
};

function remainingSeconds(deadline: number) {
  return Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
}

function Countdown({ deadline, limit }: { deadline: number; limit: number }) {
  const [seconds, setSeconds] = useState(() => remainingSeconds(deadline));
  useEffect(() => {
    let timeout: number;
    function update() {
      const remaining = deadline - Date.now();
      setSeconds(Math.max(0, Math.ceil(remaining / 1000)));
      if (remaining > 0) timeout = window.setTimeout(update, remaining % 1000 || 1000);
    }
    update();
    return () => window.clearTimeout(timeout);
  }, [deadline]);
  return (
    <div className={gameStyles.timer} data-urgent={seconds <= Math.min(3, Math.ceil(limit / 3))}>
      <div role="timer" aria-label="剩余时间"><strong>{seconds}</strong> 秒</div>
      <progress value={seconds} max={limit} aria-label="本轮剩余时间" />
    </div>
  );
}

function AnswerForm({ letter, busy, onSubmit }: { letter: string; busy: boolean; onSubmit: (word: string) => void }) {
  const [word, setWord] = useState("");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { input.current?.focus(); }, []);

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit(word);
  }

  return (
    <form onSubmit={submit}>
      <label className={styles.label} htmlFor="word-chain-input">你的单词</label>
      <div className={styles.formRow}>
        <input
          ref={input}
          id="word-chain-input"
          className={styles.input}
          value={word}
          onChange={event => setWord(event.target.value)}
          placeholder={`输入以 ${letter} 开头的单词`}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={64}
          readOnly={busy}
          aria-describedby="turn-help"
        />
        <button className={styles.submit} type="submit" disabled={busy || !word.trim()}>
          出词 <GameIcon name="right" />
        </button>
      </div>
    </form>
  );
}

export function ChallengePlay({
  challenge, difficulty, busy, onDifficultyChange, onStart, onSubmit, onRetry, onAbandon,
}: PlayProps) {
  const exitDialog = useRef<HTMLDialogElement>(null);
  const phase = challenge?.phase;
  if (!challenge || !phase || "endedAt" in phase) {
    const resultIcon = phase?.status === "timeout" ? "⏰" : phase?.status === "incorrect" ? "🐣" : undefined;
    let description: string | undefined;
    if (challenge && phase && "endedAt" in phase) {
      if (phase.status === "incorrect") {
        description = phase.reason === "wrong-letter"
          ? `这一轮需要以 ${getPrompt(challenge).nextLetter} 开头。`
          : "检查一下拼写，再试一次吧。";
      } else if (phase.status === "timeout") {
        description = "这轮还没来得及出词。";
      }
    }
    return (
      <section className={`${styles.panel} ${gameStyles.lobby}`} aria-labelledby="turn-title">
        <div role="status">
          <h2 id="turn-title" className={`${styles.panelTitle} ${gameStyles.resultTitle}`}>
            {resultIcon && <span className={gameStyles.resultIcon} aria-hidden="true">{resultIcon}</span>}
            {phase && "endedAt" in phase ? resultLabels[phase.status] : "准备挑战"}
          </h2>
          {description && <p className={styles.panelDescription}>{description}</p>}
          {challenge && <p className={gameStyles.metadata}>接对 {completedRounds(challenge)} 个</p>}
        </div>
        <div className={gameStyles.actions}>
          <div className={gameStyles.difficultyField}>
            <label className={gameStyles.difficultyLabel} htmlFor="challenge-difficulty">选择难度</label>
            <div className={gameStyles.difficultyControl}>
              <select
                id="challenge-difficulty"
                className={styles.input}
                value={difficulty}
                onChange={event => onDifficultyChange(Number(event.target.value))}
                disabled={busy}
              >
                {difficulties.map(({ label, seconds }, index) => (
                  <option key={label} value={index}>{label} · {seconds} 秒 / 轮</option>
                ))}
              </select>
            </div>
          </div>
          <button type="button" className={styles.submit} disabled={busy} onClick={onStart}>
            开始挑战
          </button>
        </div>
      </section>
    );
  }

  const { word, nextLetter } = getPrompt(challenge);
  return (
    <section className={styles.panel} aria-labelledby="turn-title">
      <div className={gameStyles.roundHeader}>
        <div>
          <p className={gameStyles.metadata}>{difficulties[challenge.difficulty].label} · 第 {completedRounds(challenge) + 1} 轮</p>
          <h2 id="turn-title" className={styles.panelTitle}>{phase.status === "playing" ? "轮到你了" : "等待 AI 接词"}</h2>
        </div>
        {phase.status === "playing" && (
          <Countdown key={phase.deadline} deadline={phase.deadline} limit={difficulties[challenge.difficulty].seconds} />
        )}
      </div>
      <p id="turn-help" className={styles.panelDescription} role="status">
        {phase.status === "playing" ? <>用 <strong>{nextLetter}</strong> 开头的英文单词接龙。</>
          : <><span lang="en">{phase.word}</span> 已提交，计时已暂停。</>}
      </p>
      <div className={styles.example} aria-label="上一词和下一词的开头">
        <GameIcon name="chain" />
        <div className={styles.exampleWords} lang="en">
          <span>{word.slice(0, -1)}<mark>{nextLetter}</mark></span>
          <GameIcon name="right" />
          <span><mark>{nextLetter}</mark>…</span>
        </div>
      </div>

      {phase.status === "playing" ? (
        <AnswerForm key={phase.deadline} letter={nextLetter} busy={busy} onSubmit={onSubmit} />
      ) : (
        <button className={styles.submit} disabled={busy} onClick={onRetry}>
          {busy ? <><span className={styles.spinner} aria-hidden="true" /> AI 接词中</> : "重试接词"}
        </button>
      )}
      <button type="button" className={styles.restart} disabled={busy} onClick={() => exitDialog.current?.showModal()}>
        退出本次挑战
      </button>
      <dialog ref={exitDialog} className={gameStyles.exitDialog} aria-labelledby="challenge-exit-title">
        <h3 id="challenge-exit-title">退出本次挑战？</h3>
        <form method="dialog" className={gameStyles.dialogActions}>
          <button className={gameStyles.secondary} autoFocus>继续挑战</button>
          <button type="button" className={gameStyles.secondary} onClick={() => {
            exitDialog.current?.close();
            onAbandon();
          }}>退出挑战</button>
        </form>
      </dialog>
    </section>
  );
}
