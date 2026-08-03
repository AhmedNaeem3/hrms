"use client";

import { Pencil, Reply, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { ModerationReasonDialog } from "@/components/feedback/ModerationReasonDialog";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { EmployeeAvatar } from "@/components/shared/EmployeeAvatar";
import { FEEDBACK_COMMENT_MAX_LENGTH } from "@/constants";
import type { ActionResult } from "@/types/actions";
import type { FeedbackCommentItem } from "@/types/feedback";
import { formatDateTimeInTimezone } from "@/utils/format-datetime";

interface FeedbackCommentProps {
  comment: FeedbackCommentItem;
  organizationTimezone: string;
  isReply: boolean;
  onReply?: () => void;
  onEdit: (commentId: string, body: string) => Promise<ActionResult>;
  onDelete: (commentId: string) => Promise<ActionResult>;
  onModerate: (commentId: string, reason: string) => Promise<ActionResult>;
}

function splitName(fullName: string): [string, string] {
  const [first, ...rest] = fullName.split(" ");
  return [first ?? "", rest.join(" ")];
}

export function FeedbackComment({
  comment,
  organizationTimezone,
  isReply,
  onReply,
  onEdit,
  onDelete,
  onModerate,
}: FeedbackCommentProps) {
  const [firstName, lastName] = splitName(comment.authorName);
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(comment.body);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isModerateOpen, setIsModerateOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const wrapperClassName = `flex gap-2${isReply ? " ml-8 border-l border-hairline pl-4" : ""}`;

  async function handleSaveEdit() {
    setIsSaving(true);
    const result = await onEdit(comment.id, draft);
    setIsSaving(false);

    if (!result.success) {
      toast.error(result.message);
      return;
    }
    setIsEditing(false);
  }

  async function handleConfirmDelete() {
    setIsDeleting(true);
    const result = await onDelete(comment.id);
    setIsDeleting(false);
    setIsDeleteOpen(false);

    if (!result.success) {
      toast.error(result.message);
      return;
    }
    toast.success("Comment deleted.");
  }

  return (
    <div className={wrapperClassName}>
      <EmployeeAvatar avatarUrl={comment.authorAvatarUrl} firstName={firstName} lastName={lastName} size="sm" />
      <div className="flex flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-baseline gap-2">
          <span className="text-body-sm font-medium text-ink">{comment.authorName}</span>
          <span className="text-caption text-steel">{formatDateTimeInTimezone(comment.createdAt, organizationTimezone)}</span>
        </div>

        {isEditing ? (
          <div className="flex flex-col gap-2">
            <textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              maxLength={FEEDBACK_COMMENT_MAX_LENGTH}
              rows={2}
              aria-label="Edit comment"
              className="w-full rounded-none border border-hairline-strong bg-canvas px-3 py-2 text-body-sm text-ink"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleSaveEdit}
                disabled={isSaving}
                className="rounded-sm bg-brand-green px-3 py-1.5 text-caption font-semibold text-on-primary disabled:opacity-60"
              >
                {isSaving ? "Saving…" : "Save"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsEditing(false);
                  setDraft(comment.body);
                }}
                className="rounded-sm px-3 py-1.5 text-caption font-semibold text-steel hover:bg-surface"
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <p className="whitespace-pre-wrap text-body-sm text-ink">{comment.body}</p>
        )}

        {!isEditing ? (
          <div className="flex items-center gap-3">
            {!isReply && onReply ? (
              <button
                type="button"
                onClick={onReply}
                className="flex items-center gap-1 text-caption font-medium text-steel hover:text-ink"
              >
                <Reply aria-hidden="true" className="h-3 w-3" />
                Reply
              </button>
            ) : null}
            {comment.canEditOrDelete ? (
              <>
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="flex items-center gap-1 text-caption font-medium text-steel hover:text-ink"
                >
                  <Pencil aria-hidden="true" className="h-3 w-3" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setIsDeleteOpen(true)}
                  className="flex items-center gap-1 text-caption font-medium text-steel hover:text-danger-text"
                >
                  <Trash2 aria-hidden="true" className="h-3 w-3" />
                  Delete
                </button>
              </>
            ) : null}
            {comment.canModerate ? (
              <button
                type="button"
                onClick={() => setIsModerateOpen(true)}
                className="text-caption font-medium text-danger-text hover:underline"
              >
                Remove (moderation)
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      <ConfirmDialog
        open={isDeleteOpen}
        title="Delete this comment?"
        description={
          isReply
            ? "This removes your reply. This cannot be undone."
            : "This removes your comment and any replies to it. This cannot be undone."
        }
        confirmLabel="Delete"
        tone="danger"
        isConfirming={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setIsDeleteOpen(false)}
      />

      <ModerationReasonDialog
        open={isModerateOpen}
        title="Remove this comment?"
        description={
          isReply
            ? "This removes the reply for everyone. This action is recorded in the audit log."
            : "This removes the comment and any replies to it for everyone. This action is recorded in the audit log."
        }
        confirmLabel="Remove comment"
        onClose={() => setIsModerateOpen(false)}
        onConfirm={(reason) => onModerate(comment.id, reason)}
      />
    </div>
  );
}
