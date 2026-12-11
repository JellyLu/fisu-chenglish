const paths = {
  chain: "M10 13.5a4 4 0 0 0 5.66.1l4.02-4.02a4 4 0 0 0-5.66-5.66l-2.14 2.14M14 10.5a4 4 0 0 0-5.66-.1l-4.02 4.02a4 4 0 1 0 5.66 5.66l2.14-2.14",
  left: "M20 12H4m6 6-6-6 6-6",
  right: "M4 12h16m-6-6 6 6-6 6",
  reset: "M20 10a8 8 0 1 0-.71 6M20 4v6h-6",
};

export function GameIcon({ name }: { name: keyof typeof paths }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}
