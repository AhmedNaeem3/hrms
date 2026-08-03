import { AlertTriangle } from "lucide-react";

import type { ErrorStateProps } from "@/types/ui";

export function ErrorState({
  title = "Something went wrong",
  description = "Please try again. If the problem continues, contact support.",
  action,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-3 rounded-lg border border-hairline bg-surface px-6 py-12 text-center"
    >
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-danger-bg text-danger-text">
        <AlertTriangle aria-hidden="true" className="h-5 w-5" />
      </span>
      <div className="flex flex-col gap-1">
        <p className="text-heading-5 text-ink">{title}</p>
        <p className="max-w-sm text-body-sm text-steel">{description}</p>
      </div>
      {action}
    </div>
  );
}
