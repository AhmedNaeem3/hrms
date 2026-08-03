import { MessageCircle, Sparkles } from "lucide-react";
import Link from "next/link";

import { FeedbackTagChip } from "@/components/feedback/FeedbackTagChip";
import { FeedbackTypeBadge } from "@/components/feedback/FeedbackTypeBadge";
import { FeedbackVisibilityBadge } from "@/components/feedback/FeedbackVisibilityBadge";
import { ThankButton } from "@/components/feedback/ThankButton";
import { EmployeeAvatar } from "@/components/shared/EmployeeAvatar";
import type { FeedbackEntryListItem } from "@/types/feedback";
import { formatDateTimeInTimezone } from "@/utils/format-datetime";

interface FeedbackCardProps {
  entry: FeedbackEntryListItem;
  organizationTimezone: string;
  animationDelayMs?: number;
}

function splitName(fullName: string): [string, string] {
  const [first, ...rest] = fullName.split(" ");
  return [first ?? "", rest.join(" ")];
}

export function FeedbackCard({ entry, organizationTimezone, animationDelayMs = 0 }: FeedbackCardProps) {
  const [fromFirst, fromLast] = splitName(entry.fromEmployeeName);
  const [toFirst, toLast] = splitName(entry.toEmployeeName);
  const isRecognition = entry.feedbackType === "RECOGNITION";

  return (
    <div
      style={{ animationDelay: `${animationDelayMs}ms` }}
      className={`announcement-card-enter flex flex-col gap-3 rounded-lg border p-5 transition-colors hover:border-hairline-strong ${
        isRecognition ? "border-hairline border-l-4 border-l-warning-text bg-warning-bg/30" : "border-hairline bg-canvas"
      }`}
    >
      <Link
        href={`/feedback/${entry.id}`}
        className="flex flex-col gap-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {isRecognition ? (
              <span className="inline-flex items-center gap-1 text-caption font-semibold text-warning-text">
                <Sparkles aria-hidden="true" className="h-3.5 w-3.5" />
                Recognition
              </span>
            ) : (
              <FeedbackTypeBadge type={entry.feedbackType} />
            )}
            <FeedbackVisibilityBadge visibility={entry.visibility} />
          </div>
          <span className="text-caption text-steel">{formatDateTimeInTimezone(entry.createdAt, organizationTimezone)}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <EmployeeAvatar avatarUrl={entry.fromEmployeeAvatarUrl} firstName={fromFirst} lastName={fromLast} size="sm" />
          <span className="text-body-sm font-medium text-ink">{entry.fromEmployeeName}</span>
          <span aria-hidden="true" className="text-body-sm text-steel">
            →
          </span>
          <EmployeeAvatar avatarUrl={entry.toEmployeeAvatarUrl} firstName={toFirst} lastName={toLast} size="sm" />
          <span className="text-body-sm font-medium text-ink">{entry.toEmployeeName}</span>
        </div>

        <p className="line-clamp-3 text-body-sm text-steel">{entry.excerpt}</p>

        {entry.tags.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {entry.tags.map((tag) => (
              <FeedbackTagChip key={tag.id} label={tag.name} />
            ))}
          </div>
        ) : null}
      </Link>

      {entry.visibility === "PUBLIC" ? (
        <div className="flex items-center gap-4 pt-1">
          <ThankButton feedbackEntryId={entry.id} thanked={entry.thankedByViewer} count={entry.thanksCount} />
          <Link
            href={`/feedback/${entry.id}`}
            className="flex items-center gap-1.5 text-caption text-steel hover:text-ink"
          >
            <MessageCircle aria-hidden="true" className="h-3.5 w-3.5" />
            {entry.commentCount} {entry.commentCount === 1 ? "comment" : "comments"}
          </Link>
        </div>
      ) : null}
    </div>
  );
}
