import { Pin } from "lucide-react";
import Link from "next/link";

import { AnnouncementScopeBadge } from "@/components/announcements/AnnouncementScopeBadge";
import { EmployeeAvatar } from "@/components/shared/EmployeeAvatar";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { ANNOUNCEMENT_STATUS_LABELS, ANNOUNCEMENT_STATUS_TONE } from "@/constants";
import type { AnnouncementListItem } from "@/types/announcement";
import { formatDateTimeInTimezone } from "@/utils/format-datetime";

interface AnnouncementCardProps {
  announcement: AnnouncementListItem;
  organizationTimezone: string;
  showStatus?: boolean;
  animationDelayMs?: number;
}

export function AnnouncementCard({ announcement, organizationTimezone, showStatus, animationDelayMs = 0 }: AnnouncementCardProps) {
  const [authorFirstName, ...authorRest] = announcement.authorName.split(" ");
  const authorLastName = authorRest.join(" ");

  return (
    <Link
      href={`/announcements/${announcement.id}`}
      style={{ animationDelay: `${animationDelayMs}ms` }}
      className={`announcement-card-enter flex flex-col gap-3 rounded-lg border p-5 transition-colors hover:border-hairline-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
        announcement.isPinned ? "border-hairline border-l-4 border-l-brand-green-dark bg-surface-feature/40" : "border-hairline bg-canvas"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {announcement.isPinned ? (
            <span className="inline-flex items-center gap-1 text-caption font-semibold text-brand-green-dark">
              <Pin aria-hidden="true" className="h-3.5 w-3.5 fill-current" />
              Pinned
            </span>
          ) : null}
          <AnnouncementScopeBadge scope={announcement.visibilityScope} />
          {showStatus ? (
            <StatusBadge label={ANNOUNCEMENT_STATUS_LABELS[announcement.status]} tone={ANNOUNCEMENT_STATUS_TONE[announcement.status]} />
          ) : null}
        </div>
        <span className="text-caption text-steel">
          {announcement.publishedAt
            ? formatDateTimeInTimezone(announcement.publishedAt, organizationTimezone)
            : formatDateTimeInTimezone(announcement.createdAt, organizationTimezone)}
        </span>
      </div>

      <h3 className="text-heading-5 text-ink">{announcement.title}</h3>
      <p className="line-clamp-3 text-body-sm text-steel">{announcement.excerpt}</p>

      <div className="mt-auto flex items-center gap-2 pt-1">
        <EmployeeAvatar avatarUrl={announcement.authorAvatarUrl} firstName={authorFirstName ?? ""} lastName={authorLastName} size="sm" />
        <span className="text-body-sm font-medium text-ink">{announcement.authorName}</span>
      </div>
    </Link>
  );
}
