"use client";

import { Archive, Pencil, Pin, PinOff, Send, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import {
  archiveAnnouncementAction,
  deleteAnnouncementAction,
  publishAnnouncementAction,
  setAnnouncementPinnedAction,
  unpublishAnnouncementAction,
} from "@/actions/announcements";
import { AnnouncementScopeBadge } from "@/components/announcements/AnnouncementScopeBadge";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { EmployeeAvatar } from "@/components/shared/EmployeeAvatar";
import { RichTextPreview } from "@/components/shared/RichTextPreview";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { ANNOUNCEMENT_STATUS_LABELS, ANNOUNCEMENT_STATUS_TONE } from "@/constants";
import type { AnnouncementDetail } from "@/types/announcement";
import { formatDateTimeInTimezone } from "@/utils/format-datetime";

interface AnnouncementDetailViewProps {
  announcement: AnnouncementDetail;
  organizationTimezone: string;
}

type PendingAction = "publish" | "unpublish" | "archive" | "delete" | null;

const CONFIRM_COPY: Record<
  Exclude<PendingAction, null>,
  { title: string; description: string; confirmLabel: string; tone: "default" | "danger" }
> = {
  publish: {
    title: "Publish this announcement?",
    description: "It will immediately become visible to everyone in its audience.",
    confirmLabel: "Publish",
    tone: "default",
  },
  unpublish: {
    title: "Unpublish this announcement?",
    description: "It moves back to draft and disappears from the feed and dashboards until you republish it.",
    confirmLabel: "Unpublish",
    tone: "danger",
  },
  archive: {
    title: "Archive this announcement?",
    description: "It will be unpinned and removed from the active feed, but kept for historical reference.",
    confirmLabel: "Archive",
    tone: "danger",
  },
  delete: {
    title: "Delete this draft?",
    description: "This permanently removes the draft. This cannot be undone.",
    confirmLabel: "Delete",
    tone: "danger",
  },
};

export function AnnouncementDetailView({ announcement, organizationTimezone }: AnnouncementDetailViewProps) {
  const router = useRouter();
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPinning, setIsPinning] = useState(false);

  async function handleConfirm() {
    if (!pendingAction) return;
    setIsSubmitting(true);

    const result =
      pendingAction === "publish"
        ? await publishAnnouncementAction(announcement.id)
        : pendingAction === "unpublish"
          ? await unpublishAnnouncementAction(announcement.id)
          : pendingAction === "archive"
            ? await archiveAnnouncementAction(announcement.id)
            : await deleteAnnouncementAction(announcement.id);

    setIsSubmitting(false);
    const completedAction = pendingAction;
    setPendingAction(null);

    if (!result.success) {
      toast.error(result.message);
      return;
    }

    if (completedAction === "delete") {
      toast.success("Draft deleted.");
      router.push("/announcements");
      return;
    }

    const actionLabel =
      completedAction === "publish" ? "published" : completedAction === "unpublish" ? "unpublished" : "archived";
    toast.success(`Announcement ${actionLabel}.`);
    router.refresh();
  }

  async function handleTogglePin() {
    setIsPinning(true);
    const result = await setAnnouncementPinnedAction(announcement.id, !announcement.isPinned);
    setIsPinning(false);

    if (!result.success) {
      toast.error(result.message);
      return;
    }

    toast.success(announcement.isPinned ? "Unpinned." : "Pinned to the top of the feed.");
    router.refresh();
  }

  const confirmCopy = pendingAction ? CONFIRM_COPY[pendingAction] : null;
  const [authorFirstName, ...authorRest] = announcement.authorName.split(" ");

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 rounded-lg border border-hairline bg-canvas p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <AnnouncementScopeBadge scope={announcement.visibilityScope} />
          {announcement.canManage ? (
            <StatusBadge
              label={ANNOUNCEMENT_STATUS_LABELS[announcement.status]}
              tone={ANNOUNCEMENT_STATUS_TONE[announcement.status]}
            />
          ) : null}
          {announcement.isPinned ? (
            <span className="inline-flex items-center gap-1 text-caption font-semibold text-brand-green-dark">
              <Pin aria-hidden="true" className="h-3.5 w-3.5 fill-current" />
              Pinned
            </span>
          ) : null}
        </div>

        <h1 className="text-heading-3 font-medium text-ink">{announcement.title}</h1>

        <div className="flex items-center gap-2">
          <EmployeeAvatar
            avatarUrl={announcement.authorAvatarUrl}
            firstName={authorFirstName ?? ""}
            lastName={authorRest.join(" ")}
            size="sm"
          />
          <div className="flex flex-col">
            <span className="text-body-sm font-medium text-ink">{announcement.authorName}</span>
            <span className="text-caption text-steel">
              {announcement.publishedAt
                ? formatDateTimeInTimezone(announcement.publishedAt, organizationTimezone)
                : `Created ${formatDateTimeInTimezone(announcement.createdAt, organizationTimezone)}`}
            </span>
          </div>
        </div>

        <hr className="border-hairline" />

        <RichTextPreview html={announcement.body} />
      </div>

      {announcement.canManage ? (
        <div className="flex flex-wrap items-center gap-3">
          {announcement.status !== "ARCHIVED" ? (
            <Link
              href={`/announcements/${announcement.id}/edit`}
              className="flex h-10 items-center gap-2 rounded-sm border border-hairline-strong px-4 text-button-md text-ink"
            >
              <Pencil aria-hidden="true" className="h-4 w-4" />
              Edit
            </Link>
          ) : null}

          {announcement.status === "DRAFT" ? (
            <button
              type="button"
              onClick={() => setPendingAction("publish")}
              className="flex h-10 items-center gap-2 rounded-sm bg-brand-green px-4 text-button-md text-on-primary"
            >
              <Send aria-hidden="true" className="h-4 w-4" />
              Publish
            </button>
          ) : null}

          {announcement.status === "PUBLISHED" ? (
            <>
              <button
                type="button"
                onClick={handleTogglePin}
                disabled={isPinning}
                className="flex h-10 items-center gap-2 rounded-sm border border-hairline-strong px-4 text-button-md text-ink disabled:opacity-60"
              >
                {announcement.isPinned ? (
                  <PinOff aria-hidden="true" className="h-4 w-4" />
                ) : (
                  <Pin aria-hidden="true" className="h-4 w-4" />
                )}
                {announcement.isPinned ? "Unpin" : "Pin to top"}
              </button>
              <button
                type="button"
                onClick={() => setPendingAction("unpublish")}
                className="flex h-10 items-center gap-2 rounded-sm border border-hairline-strong px-4 text-button-md text-ink"
              >
                Unpublish
              </button>
            </>
          ) : null}

          {announcement.status !== "ARCHIVED" ? (
            <button
              type="button"
              onClick={() => setPendingAction("archive")}
              className="flex h-10 items-center gap-2 rounded-sm border border-hairline-strong px-4 text-button-md text-ink"
            >
              <Archive aria-hidden="true" className="h-4 w-4" />
              Archive
            </button>
          ) : null}

          {announcement.status === "DRAFT" ? (
            <button
              type="button"
              onClick={() => setPendingAction("delete")}
              className="ml-auto flex h-10 items-center gap-2 rounded-sm px-4 text-button-md text-danger-text hover:bg-danger-bg"
            >
              <Trash2 aria-hidden="true" className="h-4 w-4" />
              Delete
            </button>
          ) : null}
        </div>
      ) : null}

      <ConfirmDialog
        open={pendingAction !== null}
        title={confirmCopy?.title ?? ""}
        description={confirmCopy?.description}
        confirmLabel={confirmCopy?.confirmLabel}
        tone={confirmCopy?.tone}
        isConfirming={isSubmitting}
        onConfirm={handleConfirm}
        onCancel={() => setPendingAction(null)}
      />
    </div>
  );
}
