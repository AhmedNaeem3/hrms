import type { PageHeaderProps } from "@/types/ui";

export function PageHeader({ title, description, breadcrumbs, actions }: PageHeaderProps) {
  return (
    <div className="flex flex-col gap-4 border-b border-hairline pb-6 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex flex-col gap-1">
        {breadcrumbs}
        <h1 className="text-heading-3 font-medium text-ink">{title}</h1>
        {description ? <p className="text-body-sm text-steel">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
    </div>
  );
}
