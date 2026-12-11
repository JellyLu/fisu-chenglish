export function PageLoading({ label = "加载中" }: { label?: string }) {
  return <div className="page-loading" role="status" aria-label={label} lang="zh-CN" />;
}
