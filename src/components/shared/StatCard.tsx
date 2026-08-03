import Link from "next/link";

import { LinkPendingIcon } from "@/components/shared/LinkButton";
import type { StatCardProps } from "@/types/dashboard";

export function StatCard({ label, value, icon: Icon, href, description }: StatCardProps) {
  const content = (
    <div className="flex h-full flex-col gap-3 rounded-lg border border-hairline bg-canvas p-6 transition-colors hover:border-hairline-strong">
      <div className="flex items-center justify-between gap-3">
        <span className="text-body-sm font-medium text-steel">{label}</span>
        {Icon ? (
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-feature text-brand-green-dark">
            {href ? (
              <LinkPendingIcon icon={<Icon aria-hidden="true" className="h-4 w-4" />} />
            ) : (
              <Icon aria-hidden="true" className="h-4 w-4" />
            )}
          </span>
        ) : null}
      </div>
      <span className="text-heading-3 text-ink">{value}</span>
      {description ? <span className="mt-auto text-caption text-steel">{description}</span> : null}
    </div>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="block h-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        {content}
      </Link>
    );
  }

  return content;
}
