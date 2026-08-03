import type { StatusTone } from "@/enums";
import type { StatusBadgeProps } from "@/types/ui";

const toneStyles: Record<StatusTone, { bg: string; text: string; dot: string }> = {
  success: { bg: "bg-success-bg", text: "text-success-text", dot: "bg-success-text" },
  warning: { bg: "bg-warning-bg", text: "text-warning-text", dot: "bg-warning-text" },
  danger: { bg: "bg-danger-bg", text: "text-danger-text", dot: "bg-danger-text" },
  info: { bg: "bg-info-bg", text: "text-info-text", dot: "bg-info-text" },
  neutral: { bg: "bg-surface-soft", text: "text-steel", dot: "bg-steel" },
};

export function StatusBadge({ label, tone = "neutral", className }: StatusBadgeProps) {
  const styles = toneStyles[tone];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-caption font-semibold ${
        styles.bg
      } ${styles.text}${className ? ` ${className}` : ""}`}
    >
      <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${styles.dot}`} />
      {label}
    </span>
  );
}
