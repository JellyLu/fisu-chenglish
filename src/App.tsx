import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { PageLoading } from "./PageLoading";
import "./App.css";

const Sentences = lazy(() => import("./pages/sentences"));
const WordChain = lazy(() => import("./pages/word-chain/WordChainGame"));

function WordChainEntry() {
  const { search } = useLocation();
  return (
    <>
      <PageLoading />
      <Navigate replace to={{ pathname: "/word-chain", search }} />
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<PageLoading />}>
        <Routes>
          <Route path="/" element={<WordChainEntry />} />
          <Route path="/word-chain" element={<WordChain />} />
          <Route path="/sentences" element={<Sentences />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
