import { useEffect } from "react";
import "@fontsource-variable/dm-sans";
import "@fontsource/young-serif/latin-400.css";

import { ChainHistory, ChallengeRecords } from "./ChainHistory";
import { ChallengePlay } from "./ChallengePlay";
import { difficulties, isFinished } from "./challenge";
import gameStyles from "./challenge.module.css";
import { GameIcon } from "./GameIcon";
import letterChain from "./letter-chain.webp";
import styles from "./index.module.css";
import { useChallenge } from "./use-challenge";

export default function WordChainGame() {
  const { game, busy, notice, selectDifficulty, start, submit, retry, abandon, reload } = useChallenge();
  const inChallenge = game?.current && !isFinished(game.current);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Word Chain · Chenglish";
    return () => { document.title = previousTitle; };
  }, []);

  return (
    <div className={styles.page} lang="zh-CN">
      <header className={`${styles.container} ${styles.header}`}>
        <div className={styles.brand}>
          <span className={styles.brandMark}><GameIcon name="chain" /></span>
          <span>Chenglish</span>
        </div>
      </header>

      <main className={styles.container}>
        <section className={`${styles.hero} ${gameStyles.hero}`} aria-labelledby="word-chain-title">
          <div className={styles.heroCopy}>
            <h1 className={styles.heroTitle} id="word-chain-title" lang="en">Word Chain</h1>
            <p className={styles.heroSubtitle}>英语接龙闯关</p>
            <p className={styles.heroDescription}>用上一词的末字母接龙。接错一个词或超时，挑战即结束。</p>
          </div>
          <img className={styles.heroArt} src={letterChain} alt="" width="1280" height="853" />
        </section>

        {notice && <p className={styles.error} role="alert">{notice}</p>}
        {game ? (
          <>
            <fieldset className={gameStyles.levels} disabled={busy || inChallenge}>
              <legend>选择关卡</legend>
              <div className={gameStyles.levelGrid}>
                {difficulties.map(({ label, seconds }, index) => {
                  const locked = index > game.profile.unlocked;
                  return (
                    <button
                      type="button"
                      key={label}
                      className={gameStyles.level}
                      aria-pressed={game.profile.difficulty === index}
                      disabled={locked}
                      onClick={() => selectDifficulty(index)}
                    >
                      <strong>{label}</strong>
                      <span>{seconds} 秒 / 轮</span>
                      {locked && <span className={gameStyles.locked}>未解锁</span>}
                    </button>
                  );
                })}
              </div>
            </fieldset>
            <div className={styles.board}>
              <ChallengePlay
                challenge={game.current}
                difficulty={game.profile.difficulty}
                busy={busy}
                onStart={start}
                onSubmit={submit}
                onRetry={retry}
                onAbandon={abandon}
              />
              <ChainHistory current={game.current} />
            </div>
            <ChallengeRecords records={game.records} />
          </>
        ) : game === null ? (
          <button className={gameStyles.secondary} onClick={reload}>重新读取存档</button>
        ) : <p role="status">正在读取挑战存档…</p>}
      </main>
    </div>
  );
}
