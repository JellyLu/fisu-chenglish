import { Fragment, useEffect, useRef } from "react";
import { GameIcon } from "./GameIcon";
import styles from "./index.module.css";

export type Turn = {
  word: string;
  wordTranslation: string;
  reply: string;
  replyTranslation: string;
};

export function ChainHistory({ turns, onRestart }: { turns: Turn[]; onRestart: () => void }) {
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [turns.length]);

  return (
    <section className={`${styles.panel} ${styles.history}`} aria-labelledby="history-title">
      <div className={styles.historyHeader}>
        <h2 className={styles.panelTitle} id="history-title">接龙记录</h2>
        <button type="button" className={styles.restart} onClick={onRestart}>
          <GameIcon name="reset" /> 重新开始
        </button>
      </div>

      {turns.length ? (
        <ol ref={list} className={styles.historyList} aria-label="出词顺序">
          {turns.map(({ word, wordTranslation, reply, replyTranslation }, index) => (
            <Fragment key={index}>
              <li className={styles.historyItem}>
                <span className={styles.historyPlayer}>你</span>
                <div>
                  <span className={styles.historyWord} lang="en">{word}</span>
                  <span className={styles.historyTranslation}>{wordTranslation}</span>
                </div>
              </li>
              <li className={styles.historyItem}>
                <span className={styles.historyComputer}>AI</span>
                <div>
                  <span className={styles.historyWord} lang="en">
                    {reply.slice(0, -1)}<mark>{reply.slice(-1)}</mark>
                  </span>
                  <span className={styles.historyTranslation}>{replyTranslation}</span>
                </div>
              </li>
            </Fragment>
          ))}
        </ol>
      ) : (
        <div className={styles.empty}>
          <div className={styles.emptyIcon}><GameIcon name="chain" /></div>
          <p className={styles.emptyTitle}>还没有出词</p>
          <p className={styles.emptyDescription}>你和 AI 的出词会显示在这里。</p>
        </div>
      )}
    </section>
  );
}
