export default function RopeMark({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <ellipse
        cx="12"
        cy="12"
        rx="9.1"
        ry="5.1"
        stroke="currentColor"
        strokeWidth="1.35"
        transform="rotate(-24 12 12)"
      />
      <ellipse
        cx="12"
        cy="12"
        rx="9.1"
        ry="5.1"
        stroke="currentColor"
        strokeWidth="1.35"
        transform="rotate(34 12 12)"
      />
    </svg>
  );
}
