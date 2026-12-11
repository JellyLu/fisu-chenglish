import { useEffect } from "react";
import "@fontsource-variable/dm-sans";
import "@fontsource/young-serif/latin-400.css";
import { PageLoading } from "../../PageLoading";

import { ChainHistory, ChallengeRecords } from "./ChainHistory";
import { ChallengePlay } from "./ChallengePlay";
import gameStyles from "./challenge.module.css";
import { GameIcon } from "./GameIcon";
import letterChain from "./letter-chain.webp";
import styles from "./index.module.css";
import { useChallenge } from "./use-challenge";

export default function WordChainGame() {
  const { game, busy, notice, selectDifficulty, start, submit, retry, abandon, reload } = useChallenge();

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Word Chain · Chenglish";
    return () => { document.title = previousTitle; };
  }, []);

  if (game === undefined) return <PageLoading label="正在读取挑战存档" />;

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
            <p className={styles.heroSubtitle}>英语接龙挑战</p>
            <p className={styles.heroDescription}>用上一词的末字母接龙。接错一个词或超时，挑战即结束。</p>
          </div>
          <img className={styles.heroArt} src={letterChain} alt="" width="1280" height="853" />
        </section>

        {notice && <p className={styles.error} role="alert">{notice}</p>}
        {game ? (
          <>
            <div className={styles.board}>
              <ChallengePlay
                challenge={game.current}
                difficulty={game.profile.difficulty}
                busy={busy}
                onDifficultyChange={selectDifficulty}
                onStart={start}
                onSubmit={submit}
                onRetry={retry}
                onAbandon={abandon}
              />
              <ChainHistory current={game.current} />
            </div>
            <ChallengeRecords records={game.records} />
          </>
        ) : (
          <button className={gameStyles.secondary} onClick={reload}>重新读取存档</button>
        )}
      </main>
    </div>
  );
}
