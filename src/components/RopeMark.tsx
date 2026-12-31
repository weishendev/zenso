export default function RopeMark({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 12c0-3.3 2-6 4.6-6C19.3 6 21 8.7 21 12s-1.7 6-4.4 6C14 18 12 15.3 12 12Zm0 0c0-3.3-2-6-4.6-6C4.7 6 3 8.7 3 12s1.7 6 4.4 6C10 18 12 15.3 12 12Z"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
    </svg>
  );
}
