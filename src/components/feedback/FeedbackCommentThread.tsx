"use client";

import { Loader2, Send } from "lucide-react";
import { useState } from "react";
import type { FormEvent } from "react";
import { toast } from "sonner";

import { FeedbackComment } from "@/components/feedback/FeedbackComment";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { FEEDBACK_COMMENT_MAX_LENGTH } from "@/constants";
import { useFeedbackThread } from "@/hooks/useFeedbackThread";
import type { FeedbackCommentItem } from "@/types/feedback";

interface FeedbackCommentThreadProps {
  feedbackEntryId: string;
  organizationTimezone: string;
}

export function FeedbackCommentThread({ feedbackEntryId, organizationTimezone }: FeedbackCommentThreadProps) {
  const { comments, loading, error, retry, postComment, editComment, removeOwnComment, moderateComment } = useFeedbackThread(
    feedbackEntryId,
    true,
  );
  const [draft, setDraft] = useState("");
  const [replyTo, setReplyTo] = useState<FeedbackCommentItem | null>(null);
  const [isPosting, setIsPosting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!draft.trim()) return;

    setIsPosting(true);
    const result = await postComment(draft.trim(), replyTo?.id ?? null);
    setIsPosting(false);

    if (!result.success) {
      toast.error(result.message);
      return;
    }

    setDraft("");
    setReplyTo(null);
  }

  const topLevel = comments.filter((comment) => comment.parentCommentId === null);
  const repliesByParent = new Map<string, FeedbackCommentItem[]>();
  for (const comment of comments) {
    if (!comment.parentCommentId) continue;
    const existing = repliesByParent.get(comment.parentCommentId) ?? [];
    existing.push(comment);
    repliesByParent.set(comment.parentCommentId, existing);
  }

  return (
    <div className="flex flex-col gap-4 rounded-lg border border-hairline bg-canvas p-6">
      <h2 className="text-heading-5 text-ink">Comments</h2>

      {error ? (
        <ErrorState
          description={error}
          action={
            <button
              type="button"
              onClick={retry}
              className="rounded-sm border border-hairline-strong px-4 py-2 text-button-md text-ink"
            >
              Try again
            </button>
          }
        />
      ) : loading ? (
        <LoadingSkeleton variant="comment" rows={3} />
      ) : topLevel.length === 0 ? (
        <EmptyState title="No comments yet" description="Add the first one." />
      ) : (
        <div className="flex flex-col gap-4">
          {topLevel.map((comment) => (
            <div key={comment.id} className="flex flex-col gap-3">
              <FeedbackComment
                comment={comment}
                organizationTimezone={organizationTimezone}
                isReply={false}
                onReply={() => setReplyTo(comment)}
                onEdit={editComment}
                onDelete={removeOwnComment}
                onModerate={moderateComment}
              />
              {(repliesByParent.get(comment.id) ?? []).map((reply) => (
                <FeedbackComment
                  key={reply.id}
                  comment={reply}
                  organizationTimezone={organizationTimezone}
                  isReply
                  onEdit={editComment}
                  onDelete={removeOwnComment}
                  onModerate={moderateComment}
                />
              ))}
            </div>
          ))}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-2 border-t border-hairline pt-4">
        {replyTo ? (
          <div className="flex items-center justify-between rounded-sm bg-surface px-3 py-1.5 text-caption text-steel">
            Replying to {replyTo.authorName}
            <button type="button" onClick={() => setReplyTo(null)} className="font-semibold text-ink hover:underline">
              Cancel
            </button>
          </div>
        ) : null}
        <div className="flex items-end gap-2">
          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            maxLength={FEEDBACK_COMMENT_MAX_LENGTH}
            rows={2}
            placeholder={replyTo ? `Reply to ${replyTo.authorName}…` : "Add a comment…"}
            aria-label="Add a comment"
            disabled={isPosting}
            className="w-full flex-1 rounded-none border border-hairline-strong bg-canvas px-3 py-2 text-body-sm text-ink disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={isPosting || !draft.trim()}
            aria-label={isPosting ? "Posting comment…" : "Post comment"}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm bg-brand-green text-on-primary disabled:opacity-60"
          >
            {isPosting ? (
              <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
            ) : (
              <Send aria-hidden="true" className="h-4 w-4" />
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
