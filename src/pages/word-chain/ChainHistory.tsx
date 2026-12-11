import { useEffect, useRef } from "react";
import { difficulties, type Challenge } from "./challenge";
import gameStyles from "./challenge.module.css";
import { GameIcon } from "./GameIcon";
import styles from "./index.module.css";

const sources = { seed: "起", player: "你", ai: "AI" };
const dateFormat = new Intl.DateTimeFormat("zh-CN", {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function formatDate(date: Date) {
  const { year, month, day, hour, minute } = Object.fromEntries(
    dateFormat.formatToParts(date).map(({ type, value }) => [type, value]),
  );
  return `${year}-${month}-${day} ${hour}:${minute}`;
}

function formatDuration(milliseconds: number) {
  const tenths = Math.floor(Math.max(0, milliseconds) / 100);
  if (tenths === 0) return "不到 0.1 秒";

  const hours = Math.floor(tenths / 36_000);
  const minutes = Math.floor(tenths / 600) % 60;
  const seconds = (tenths % 600) / 10;
  return [
    hours ? `${hours} 小时` : "",
    minutes ? `${minutes} 分` : "",
    `${seconds} 秒`,
  ].filter(Boolean).join(" ");
}

function WordList({ words, follow = false }: { words: Challenge["words"]; follow?: boolean }) {
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    if (follow && list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [follow, words.length]);

  return (
    <ol
      className={follow ? styles.historyList : `${styles.historyList} ${gameStyles.recordWords}`}
      ref={list}
      aria-label="出词顺序"
    >
      {words.map(({ source, word, translation }, index) => (
        <li className={styles.historyItem} key={index}>
          <span className={source === "player" ? styles.historyPlayer : styles.historyComputer}>
            {sources[source]}
          </span>
          <div>
            <span className={styles.historyWord} lang="en">
              {source === "player" ? word : <>{word.slice(0, -1)}<mark>{word.slice(-1)}</mark></>}
            </span>
            <span className={styles.historyTranslation}>{translation ?? "暂无中文释义"}</span>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function ChainHistory({ current }: { current?: Challenge }) {
  return (
    <section className={`${styles.panel} ${styles.history}`} aria-labelledby="history-title">
      <div className={styles.historyHeader}>
        <h2 className={styles.panelTitle} id="history-title">接龙记录</h2>
      </div>
      {current ? <WordList key={current.id} words={current.words} follow /> : (
        <div className={styles.empty}>
          <div className={styles.emptyIcon}><GameIcon name="chain" /></div>
          <p className={styles.emptyTitle}>还没有出词</p>
        </div>
      )}
    </section>
  );
}

export function ChallengeRecords({ records }: { records: Challenge[] }) {
  return (
    <section className={`${styles.panel} ${gameStyles.records}`} aria-labelledby="records-title">
      <h2 className={styles.panelTitle} id="records-title">挑战记录</h2>
      {records.length === 0 ? <p className={gameStyles.metadata}>完成一次挑战后，记录会保存在此浏览器。</p> : (
        <ul className={gameStyles.recordList}>
          {records.map(record => {
            if (!("endedAt" in record.phase)) return null;
            const { endedAt } = record.phase;
            const endDate = new Date(endedAt);
            const completedWords = record.words.filter(entry => entry.source !== "seed" && entry.translation).length;
            return (
              <li key={record.id}>
                <details className={gameStyles.record}>
                  <summary className={gameStyles.recordSummary}>
                    <span className={gameStyles.recordMeta}>
                      <strong>{difficulties[record.difficulty].label}</strong>
                      <time dateTime={endDate.toISOString()}>{formatDate(endDate)}</time>
                      <span>总用时 <strong>{formatDuration(endedAt - record.startedAt)}</strong></span>
                      <span>总词数 <strong>{completedWords} 个</strong></span>
                    </span>
                  </summary>
                  <WordList words={record.words} />
                </details>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
