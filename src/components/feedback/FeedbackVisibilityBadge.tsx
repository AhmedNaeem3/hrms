import { Globe2, Lock, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { FEEDBACK_VISIBILITY_LABELS } from "@/constants";
import type { FeedbackVisibility } from "@/enums";

const VISIBILITY_STYLES: Record<FeedbackVisibility, { bg: string; text: string; icon: LucideIcon }> = {
  PUBLIC: { bg: "bg-success-bg", text: "text-success-text", icon: Globe2 },
  PRIVATE: { bg: "bg-danger-bg", text: "text-danger-text", icon: Lock },
  MANAGER_ONLY: { bg: "bg-warning-bg", text: "text-warning-text", icon: Users },
};

interface FeedbackVisibilityBadgeProps {
  visibility: FeedbackVisibility;
  className?: string;
}

export function FeedbackVisibilityBadge({ visibility, className }: FeedbackVisibilityBadgeProps) {
  const { bg, text, icon: Icon } = VISIBILITY_STYLES[visibility];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-caption font-semibold ${bg} ${text}${
        className ? ` ${className}` : ""
      }`}
    >
      <Icon aria-hidden="true" className="h-3 w-3" />
      {FEEDBACK_VISIBILITY_LABELS[visibility]}
    </span>
  );
}
