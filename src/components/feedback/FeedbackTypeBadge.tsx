import { StatusBadge } from "@/components/shared/StatusBadge";
import { FEEDBACK_TYPE_LABELS, FEEDBACK_TYPE_TONE } from "@/constants";
import type { FeedbackType } from "@/enums";

interface FeedbackTypeBadgeProps {
  type: FeedbackType;
  className?: string;
}

export function FeedbackTypeBadge({ type, className }: FeedbackTypeBadgeProps) {
  return <StatusBadge label={FEEDBACK_TYPE_LABELS[type]} tone={FEEDBACK_TYPE_TONE[type]} className={className} />;
}
