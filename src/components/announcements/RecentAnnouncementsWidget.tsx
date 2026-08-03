import { Megaphone, Pin } from "lucide-react";
import Link from "next/link";

import { AnnouncementScopeBadge } from "@/components/announcements/AnnouncementScopeBadge";
import type { AnnouncementListItem } from "@/types/announcement";
import { formatDateTimeInTimezone } from "@/utils/format-datetime";

interface RecentAnnouncementsWidgetProps {
  announcements: AnnouncementListItem[];
  organizationTimezone: string;
}

export function RecentAnnouncementsWidget({ announcements, organizationTimezone }: RecentAnnouncementsWidgetProps) {
  return (
    <section className="flex flex-col gap-4 rounded-lg border border-hairline bg-canvas p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-heading-5 text-ink">
          <Megaphone aria-hidden="true" className="h-4 w-4 text-brand-green-dark" />
          Announcements
        </h2>
        <Link href="/announcements" className="text-body-sm text-brand-green-dark hover:underline">
          View all
        </Link>
      </div>

      {announcements.length === 0 ? (
        <p className="text-body-sm text-steel">No announcements right now.</p>
      ) : (
        <ul className="flex flex-col gap-1 divide-y divide-hairline-soft">
          {announcements.map((announcement) => (
            <li key={announcement.id}>
              <Link
                href={`/announcements/${announcement.id}`}
                className="flex flex-col gap-1.5 py-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                <div className="flex flex-wrap items-center gap-2">
                  {announcement.isPinned ? (
                    <Pin aria-hidden="true" className="h-3.5 w-3.5 shrink-0 fill-current text-brand-green-dark" />
                  ) : null}
                  <AnnouncementScopeBadge scope={announcement.visibilityScope} />
                </div>
                <span className="line-clamp-1 text-body-sm font-medium text-ink">{announcement.title}</span>
                <span className="text-caption text-steel">
                  {announcement.publishedAt ? formatDateTimeInTimezone(announcement.publishedAt, organizationTimezone) : ""}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
