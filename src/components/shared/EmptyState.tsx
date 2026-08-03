import type { EmptyStateProps } from "@/types/ui";

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-hairline-strong bg-surface px-6 py-12 text-center">
      {Icon ? (
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-surface-soft text-steel">
          <Icon aria-hidden="true" className="h-5 w-5" />
        </span>
      ) : null}
      <div className="flex flex-col gap-1">
        <p className="text-heading-5 text-ink">{title}</p>
        {description ? <p className="max-w-sm text-body-sm text-steel">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}
