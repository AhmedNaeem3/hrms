interface FeedbackTagChipProps {
  label: string;
}

export function FeedbackTagChip({ label }: FeedbackTagChipProps) {
  return (
    <span className="inline-flex items-center rounded-full border border-hairline bg-surface px-2.5 py-0.5 text-caption text-steel">
      {label}
    </span>
  );
}
