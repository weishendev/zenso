export default function EnsoMark({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M17.7 7.6c-1.3-2.3-3.7-3.6-6.1-3.3-3.1.4-5.5 3-5.3 6.1.2 3.2 2.9 5.6 6 5.3 2.8-.2 5-2.3 5.2-5"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
    </svg>
  );
}
