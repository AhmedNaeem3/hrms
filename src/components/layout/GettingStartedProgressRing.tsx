import Link from "next/link";

const RADIUS = 9;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function GettingStartedProgressRing({ completedCount, totalCount }: { completedCount: number; totalCount: number }) {
  const percent = totalCount === 0 ? 0 : completedCount / totalCount;
  const offset = CIRCUMFERENCE * (1 - percent);

  return (
    <Link
      href="/getting-started"
      title={`Getting started: ${completedCount} of ${totalCount} steps complete`}
      aria-label={`Getting started: ${completedCount} of ${totalCount} steps complete`}
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm hover:bg-forest-800"
    >
      <svg viewBox="0 0 24 24" className="h-6 w-6 -rotate-90">
        <circle cx="12" cy="12" r={RADIUS} className="fill-none stroke-forest-700" strokeWidth="3" />
        <circle
          cx="12"
          cy="12"
          r={RADIUS}
          className="fill-none stroke-brand-green transition-[stroke-dashoffset]"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={offset}
        />
      </svg>
    </Link>
  );
}
