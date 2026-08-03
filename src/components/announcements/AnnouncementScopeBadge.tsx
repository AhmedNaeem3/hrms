import { Building2, Globe2, MapPin } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { ANNOUNCEMENT_SCOPE_LABELS } from "@/constants";
import type { AnnouncementScope } from "@/enums";
import type { AnnouncementScopeBadgeProps } from "@/types/announcement";

const SCOPE_STYLES: Record<AnnouncementScope, { bg: string; icon: LucideIcon }> = {
  ORGANIZATION: { bg: "bg-accent-blue", icon: Globe2 },
  DEPARTMENT: { bg: "bg-accent-purple", icon: Building2 },
  LOCATION: { bg: "bg-accent-orange", icon: MapPin },
};

export function AnnouncementScopeBadge({ scope, className }: AnnouncementScopeBadgeProps) {
  const { bg, icon: Icon } = SCOPE_STYLES[scope];

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-caption font-semibold text-on-dark ${bg}${
        className ? ` ${className}` : ""
      }`}
    >
      <Icon aria-hidden="true" className="h-3 w-3" />
      {ANNOUNCEMENT_SCOPE_LABELS[scope]}
    </span>
  );
}
