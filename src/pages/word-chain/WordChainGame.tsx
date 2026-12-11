import { useEffect, useRef, useState, type SubmitEvent } from "react";
import { Link } from "react-router-dom";
import "@fontsource-variable/dm-sans";
import "@fontsource/young-serif/latin-400.css";

import { getNextWord } from "../../api/deep-seek";
import { ChainHistory, type Turn } from "./ChainHistory";
import { GameIcon } from "./GameIcon";
import letterChain from "./letter-chain.webp";
import styles from "./index.module.css";

const exampleWords = ["apple", "river", "train"];
const englishWord = /^[a-z]+(?:[-'][a-z]+)*$/;

export default function WordChainGame() {
  const [inputWord, setInputWord] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<{ message: string; invalidInput?: true }>();
  const input = useRef<HTMLInputElement>(null);
  const pendingRequest = useRef<AbortController | null>(null);
  const lastReply = turns.at(-1)?.reply;
  const nextLetter = lastReply?.slice(-1);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Word Chain · Chenglish";
    return () => {
      pendingRequest.current?.abort();
      document.title = previousTitle;
    };
  }, []);

  function updateWord(word: string) {
    setInputWord(word);
    setError(undefined);
  }

  function restart() {
    pendingRequest.current?.abort();
    pendingRequest.current = null;
    setTurns([]);
    setIsLoading(false);
    updateWord("");
    input.current?.focus();
  }

  async function submitWord(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pendingRequest.current) return;

    const word = inputWord.trim().toLowerCase();
    if (!englishWord.test(word) || word.length > 64) {
      setError({ message: "请输入一个英文单词。", invalidInput: true });
      input.current?.focus();
      return;
    }

    if (nextLetter && word[0] !== nextLetter) {
      setError({ message: `请用 ${nextLetter} 开头的英文单词接龙。`, invalidInput: true });
      input.current?.focus();
      return;
    }

    const request = new AbortController();
    pendingRequest.current = request;
    setError(undefined);
    setIsLoading(true);
    input.current?.focus();

    try {
      const { nextWord, wordTranslation, nextWordTranslation } = await getNextWord(word, request.signal);
      const reply = nextWord.trim().toLowerCase();
      if (request.signal.aborted) return;
      if (!englishWord.test(reply) || reply[0] !== word.slice(-1)) {
        setError({ message: "AI 这次没有接上，再试一次吧。" });
        return;
      }

      setTurns(previous => [...previous, { word, reply, wordTranslation, replyTranslation: nextWordTranslation }]);
      setInputWord("");
    } catch {
      if (!request.signal.aborted) setError({ message: "暂时无法获取 AI 的单词，请再试一次。" });
    } finally {
      if (pendingRequest.current === request) {
        pendingRequest.current = null;
        setIsLoading(false);
      }
    }
  }

  return (
    <div className={styles.page} lang="zh-CN">
      <header className={`${styles.container} ${styles.header}`}>
        <div className={styles.brand}>
          <span className={styles.brandMark}><GameIcon name="chain" /></span>
          <span>Chenglish</span>
        </div>
        <Link className={styles.homeLink} to="/">
          <GameIcon name="left" /> 返回首页
        </Link>
      </header>

      <main className={styles.container}>
        <section className={styles.hero} aria-labelledby="word-chain-title">
          <div className={styles.heroCopy}>
            <h1 className={styles.heroTitle} id="word-chain-title" lang="en">Word Chain</h1>
            <p className={styles.heroSubtitle}>英语单词接龙</p>
            <p className={styles.heroDescription}>用上一个词的最后一个字母，接出下一个英文单词。</p>
          </div>
          <img className={styles.heroArt} src={letterChain} alt="" width="1280" height="853" />
        </section>

        <div className={styles.board}>
          <section className={`${styles.panel} ${styles.play}`} aria-labelledby="turn-title">
            <h2 id="turn-title" className={styles.panelTitle}>轮到你了</h2>
            <p id="turn-help" className={styles.panelDescription} role="status">
              {isLoading ? "AI 正在接词…" : nextLetter
                ? <>用 <strong>{nextLetter}</strong> 开头的英文单词接龙。</>
                : "输入一个英文单词来开始。"}
            </p>

            <div className={styles.example} aria-label={lastReply ? "上一词和下一词的开头" : "接龙示例"}>
              <GameIcon name="chain" />
              <div className={styles.exampleWords} lang="en">
                {lastReply ? (
                  <>
                    <span>{lastReply.slice(0, -1)}<mark>{lastReply.slice(-1)}</mark></span>
                    <GameIcon name="right" />
                    <span><mark>{nextLetter}</mark>…</span>
                  </>
                ) : (
                  <>
                    <span>appl<mark>e</mark></span>
                    <GameIcon name="right" />
                    <span>eagl<mark>e</mark></span>
                    <GameIcon name="right" />
                    <span>elephan<mark>t</mark></span>
                  </>
                )}
              </div>
            </div>

            <form onSubmit={submitWord} className={styles.form}>
              <label className={styles.label} htmlFor="word-chain-input">你的单词</label>
              <div className={styles.formRow}>
                <input
                  ref={input}
                  id="word-chain-input"
                  className={styles.input}
                  value={inputWord}
                  onChange={event => updateWord(event.target.value)}
                  placeholder={nextLetter ? `输入以 ${nextLetter} 开头的单词` : "输入英文单词"}
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  maxLength={64}
                  readOnly={isLoading}
                  aria-invalid={error?.invalidInput}
                  aria-describedby={error ? "turn-help word-chain-error" : "turn-help"}
                />
                <button className={styles.submit} type="submit" disabled={isLoading}>
                  {isLoading ? <><span className={styles.spinner} aria-hidden="true" /> 接词中</>
                    : <>出词 <GameIcon name="right" /></>}
                </button>
              </div>
              {error && <p className={styles.error} id="word-chain-error" role="alert">{error.message}</p>}
            </form>

            {!lastReply && (
              <div className={styles.suggestions}>
                <p className={styles.label}>试试这些词</p>
                <div className={styles.suggestionRow}>
                  {exampleWords.map(word => (
                    <button
                      className={styles.suggestion}
                      type="button"
                      lang="en"
                      key={word}
                      disabled={isLoading}
                      onClick={() => {
                        updateWord(word);
                        input.current?.focus();
                      }}
                    >
                      {word}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>

          <ChainHistory turns={turns} onRestart={restart} />
        </div>
      </main>
    </div>
  );
}
