"use client";

import { useCallback, useEffect, useState } from "react";

import {
  createFeedbackCommentAction,
  deleteFeedbackCommentAction,
  listFeedbackCommentsAction,
  moderateFeedbackCommentAction,
  updateFeedbackCommentAction,
} from "@/actions/feedback";
import type { ActionResult } from "@/types/actions";
import type { FeedbackCommentItem } from "@/types/feedback";

export function useFeedbackThread(feedbackEntryId: string, enabled: boolean) {
  const [comments, setComments] = useState<FeedbackCommentItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    const result = await listFeedbackCommentsAction(feedbackEntryId);
    setLoading(false);

    if (result.success && result.data) {
      setError(null);
      setComments(result.data);
    } else if (!result.success) {
      setError(result.message);
    }
  }, [feedbackEntryId, enabled]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  const postComment = useCallback(
    async (body: string, parentCommentId: string | null): Promise<ActionResult<{ id: string }>> => {
      const result = await createFeedbackCommentAction(feedbackEntryId, { body, parentCommentId });
      if (result.success) await load();
      return result;
    },
    [feedbackEntryId, load],
  );

  const editComment = useCallback(
    async (commentId: string, body: string): Promise<ActionResult> => {
      const result = await updateFeedbackCommentAction(commentId, { body });
      if (result.success) await load();
      return result;
    },
    [load],
  );

  const removeOwnComment = useCallback(
    async (commentId: string): Promise<ActionResult> => {
      const result = await deleteFeedbackCommentAction(commentId);
      if (result.success) await load();
      return result;
    },
    [load],
  );

  const moderateComment = useCallback(
    async (commentId: string, reason: string): Promise<ActionResult> => {
      const result = await moderateFeedbackCommentAction(commentId, { reason });
      if (result.success) await load();
      return result;
    },
    [load],
  );

  return { comments, loading, error, retry: load, postComment, editComment, removeOwnComment, moderateComment };
}
