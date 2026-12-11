import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import "./App.css";

const Home = lazy(() => import("./pages/home"));
const WordChain = lazy(() => import("./pages/word-chain/WordChainGame"));

function HomeEntry() {
  const { hash, search } = useLocation();
  return hash === "#/word-chain"
    ? <Navigate replace to={{ pathname: "/word-chain", search }} />
    : <Home />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<p role="status">加载中…</p>}>
        <Routes>
          <Route path="/" element={<HomeEntry />} />
          <Route path="/word-chain" element={<WordChain />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
