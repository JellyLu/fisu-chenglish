import { useEffect } from "react";
import { Link } from "react-router-dom";
import "@fontsource-variable/dm-sans";
import "@fontsource/young-serif/latin-400.css";
import { GameIcon } from "../word-chain/GameIcon";
import data from "./data";
import styles from "./index.module.css";

function SentenceSection({ name, sentences, initiallyOpen }: SectionType & { initiallyOpen: boolean }) {
  return (
    <details className={styles.section} open={initiallyOpen}>
      <summary className={styles.sectionHeader}>
        <strong>{name}</strong>
        <span className={styles.count}>{sentences.length} 句</span>
        <svg className={styles.chevron} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="m5 9 7 7 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </summary>
      <ol className={styles.sentences} role="list">
        {sentences.map(({ id, en, cn, sc }, index) => (
          <li className={styles.sentence} key={id ?? index}>
            <span className={styles.number} aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
            <div>
              <p className={styles.english} lang="en">{en}</p>
              <p className={styles.translation}>{cn}</p>
              {sc && <p className={styles.translation}>{sc}</p>}
            </div>
          </li>
        ))}
      </ol>
    </details>
  );
}

export default function Sentences() {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = "大运英语 100 句 · Chenglish";
    return () => { document.title = previousTitle; };
  }, []);

  return (
    <div className={styles.page} lang="zh-CN">
      <header className={styles.header}>
        <div className={`${styles.shell} ${styles.headerContent}`}>
          <span className={styles.brand} lang="en"><GameIcon name="chain" /> Chenglish</span>
          <Link className={styles.gameLink} to="/word-chain">单词接龙</Link>
        </div>
      </header>

      <main>
        <section className={styles.intro} aria-labelledby="sentences-title">
          <div className={styles.shell}>
            <h1 id="sentences-title">大运英语 100 句</h1>
            <p lang="en">2023 Summer Universiade</p>
          </div>
        </section>
        <div className={styles.collection}>
          {data.map((section, index) => (
            <SentenceSection {...section} key={section.id ?? section.name} initiallyOpen={index === 0} />
          ))}
        </div>
      </main>
    </div>
  );
}
