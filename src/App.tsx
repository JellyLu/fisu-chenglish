import { lazy, Suspense } from "react";
import { HashRouter, Route, Routes } from "react-router-dom";
import "./App.css";

const Home = lazy(() => import("./pages/home"));
const WordChain = lazy(() => import("./pages/word-chain/WordChainGame"));

export default function App() {
  return (
    <HashRouter>
      <Suspense fallback={<p role="status">加载中…</p>}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/word-chain" element={<WordChain />} />
        </Routes>
      </Suspense>
    </HashRouter>
  );
}
