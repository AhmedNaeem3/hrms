"use client";

import { Archive, Pencil } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { moderateFeedbackEntryAction, retractFeedbackEntryAction } from "@/actions/feedback";
import { FeedbackCommentThread } from "@/components/feedback/FeedbackCommentThread";
import { FeedbackEditForm } from "@/components/feedback/FeedbackEditForm";
import { FeedbackTagChip } from "@/components/feedback/FeedbackTagChip";
import { FeedbackTypeBadge } from "@/components/feedback/FeedbackTypeBadge";
import { FeedbackVisibilityBadge } from "@/components/feedback/FeedbackVisibilityBadge";
import { ModerationReasonDialog } from "@/components/feedback/ModerationReasonDialog";
import { ThankButton } from "@/components/feedback/ThankButton";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { EmployeeAvatar } from "@/components/shared/EmployeeAvatar";
import { RichTextPreview } from "@/components/shared/RichTextPreview";
import type { FeedbackEntryDetail } from "@/types/feedback";
import { formatDateTimeInTimezone } from "@/utils/format-datetime";

interface FeedbackDetailViewProps {
  entry: FeedbackEntryDetail;
  organizationTimezone: string;
}

function splitName(fullName: string): [string, string] {
  const [first, ...rest] = fullName.split(" ");
  return [first ?? "", rest.join(" ")];
}

export function FeedbackDetailView({ entry, organizationTimezone }: FeedbackDetailViewProps) {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [isRetractOpen, setIsRetractOpen] = useState(false);
  const [isModerateOpen, setIsModerateOpen] = useState(false);
  const [isRetracting, setIsRetracting] = useState(false);

  const [fromFirst, fromLast] = splitName(entry.fromEmployeeName);
  const [toFirst, toLast] = splitName(entry.toEmployeeName);

  async function handleRetract() {
    setIsRetracting(true);
    const result = await retractFeedbackEntryAction(entry.id);
    setIsRetracting(false);
    setIsRetractOpen(false);

    if (!result.success) {
      toast.error(result.message);
      return;
    }
    toast.success("Feedback retracted.");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 rounded-lg border border-hairline bg-canvas p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <FeedbackTypeBadge type={entry.feedbackType} />
          <FeedbackVisibilityBadge visibility={entry.visibility} />
          {entry.status === "ARCHIVED" ? (
            <span className="text-caption font-semibold text-danger-text">Archived</span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <EmployeeAvatar avatarUrl={entry.fromEmployeeAvatarUrl} firstName={fromFirst} lastName={fromLast} />
            <div className="flex flex-col">
              <span className="text-body-sm font-medium text-ink">{entry.fromEmployeeName}</span>
              <span className="text-caption text-steel">From</span>
            </div>
          </div>
          <span aria-hidden="true" className="text-heading-5 text-steel">
            →
          </span>
          <div className="flex items-center gap-2">
            <EmployeeAvatar avatarUrl={entry.toEmployeeAvatarUrl} firstName={toFirst} lastName={toLast} />
            <div className="flex flex-col">
              <span className="text-body-sm font-medium text-ink">{entry.toEmployeeName}</span>
              <span className="text-caption text-steel">To</span>
            </div>
          </div>
        </div>

        <span className="text-caption text-steel">{formatDateTimeInTimezone(entry.createdAt, organizationTimezone)}</span>

        <hr className="border-hairline" />

        {isEditing ? (
          <FeedbackEditForm
            entry={entry}
            onSaved={() => {
              setIsEditing(false);
              router.refresh();
            }}
            onCancel={() => setIsEditing(false)}
          />
        ) : (
          <>
            <RichTextPreview html={entry.messageBody} />

            {entry.relatedReference ? (
              <p className="text-body-sm text-steel">
                <span className="font-medium text-ink">Related: </span>
                {entry.relatedReference}
              </p>
            ) : null}

            {entry.tags.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {entry.tags.map((tag) => (
                  <FeedbackTagChip key={tag.id} label={tag.name} />
                ))}
              </div>
            ) : null}

            {entry.visibility === "PUBLIC" ? (
              <div>
                <ThankButton feedbackEntryId={entry.id} thanked={entry.thankedByViewer} count={entry.thanksCount} />
              </div>
            ) : null}
          </>
        )}
      </div>

      {!isEditing && (entry.canEdit || entry.canManage) && entry.status === "ACTIVE" ? (
        <div className="flex flex-wrap items-center gap-3">
          {entry.canEdit ? (
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="flex h-10 items-center gap-2 rounded-sm border border-hairline-strong px-4 text-button-md text-ink"
            >
              <Pencil aria-hidden="true" className="h-4 w-4" />
              Edit
            </button>
          ) : null}
          {entry.canEdit ? (
            <button
              type="button"
              onClick={() => setIsRetractOpen(true)}
              className="flex h-10 items-center gap-2 rounded-sm border border-hairline-strong px-4 text-button-md text-ink"
            >
              <Archive aria-hidden="true" className="h-4 w-4" />
              Retract
            </button>
          ) : null}
          {entry.canManage ? (
            <button
              type="button"
              onClick={() => setIsModerateOpen(true)}
              className="ml-auto flex h-10 items-center gap-2 rounded-sm px-4 text-button-md text-danger-text hover:bg-danger-bg"
            >
              <Archive aria-hidden="true" className="h-4 w-4" />
              Archive (moderation)
            </button>
          ) : null}
        </div>
      ) : null}

      {entry.visibility === "PUBLIC" && entry.status === "ACTIVE" ? (
        <FeedbackCommentThread feedbackEntryId={entry.id} organizationTimezone={organizationTimezone} />
      ) : null}

      <ConfirmDialog
        open={isRetractOpen}
        title="Retract this feedback?"
        description="It will be archived and removed from feeds. This cannot be undone."
        confirmLabel="Retract"
        tone="danger"
        isConfirming={isRetracting}
        onConfirm={handleRetract}
        onCancel={() => setIsRetractOpen(false)}
      />

      <ModerationReasonDialog
        open={isModerateOpen}
        title="Archive this feedback?"
        description="It will be removed from feeds for everyone except its author, recipient, and Admin/HR. This action is recorded in the audit log."
        confirmLabel="Archive"
        onClose={() => setIsModerateOpen(false)}
        onConfirm={async (reason) => {
          const result = await moderateFeedbackEntryAction(entry.id, { reason });
          if (result.success) {
            toast.success("Feedback archived.");
            router.refresh();
          }
          return result;
        }}
      />
    </div>
  );
}
