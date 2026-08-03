"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import {
  listEmployeeFeedbackAction,
  listMyGivenFeedbackAction,
  listMyReceivedFeedbackAction,
  listRecognitionFeedAction,
} from "@/actions/feedback";
import type { FeedbackType } from "@/enums";
import type { FeedbackEntryListItem, UseFeedbackFeedInitialData } from "@/types/feedback";

export type FeedbackFeedKind = "recognition" | "given" | "received" | "employee";

interface FeedbackFeedPagination {
  totalCount: number;
  totalPages: number;
  currentPage: number;
  limit: number;
}

const DEFAULT_PAGINATION: FeedbackFeedPagination = { totalCount: 0, totalPages: 0, currentPage: 1, limit: 10 };

export function useFeedbackFeed(kind: FeedbackFeedKind, employeeId?: string, initialData?: UseFeedbackFeedInitialData) {
  const [entries, setEntries] = useState<FeedbackEntryListItem[]>(initialData?.items ?? []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPageState] = useState(1);
  const [pagination, setPagination] = useState<FeedbackFeedPagination>(
    initialData
      ? {
          totalCount: initialData.totalCount,
          totalPages: Math.max(1, Math.ceil(initialData.totalCount / initialData.pageSize)),
          currentPage: 1,
          limit: initialData.pageSize,
        }
      : DEFAULT_PAGINATION,
  );
  const [type, setTypeState] = useState<FeedbackType | null>(null);
  const skipNextFetch = useRef(initialData !== undefined);

  const fetchEntries = useCallback(
    async (targetPage: number, targetType: FeedbackType | null) => {
      setLoading(true);
      try {
        const result =
          kind === "recognition"
            ? await listRecognitionFeedAction({ type: targetType ?? undefined }, targetPage)
            : kind === "given"
              ? await listMyGivenFeedbackAction(targetPage)
              : kind === "received"
                ? await listMyReceivedFeedbackAction(targetPage)
                : await listEmployeeFeedbackAction(employeeId ?? "", targetPage);

        if (result.success && result.data) {
          setError(null);
          setEntries(result.data.items);
          setPagination({
            totalCount: result.data.totalCount,
            totalPages: Math.max(1, Math.ceil(result.data.totalCount / result.data.pageSize)),
            currentPage: targetPage,
            limit: result.data.pageSize,
          });
        } else if (!result.success) {
          setError(result.message);
        }
      } catch (caughtError) {
        console.error("Failed to fetch feedback:", caughtError);
        setError("Could not load feedback. Please try again.");
      } finally {
        setLoading(false);
      }
    },
    [kind, employeeId],
  );

  useEffect(() => {
    if (skipNextFetch.current) {
      skipNextFetch.current = false;
      return;
    }

    fetchEntries(page, type);
  }, [page, type, fetchEntries]);

  const retry = useCallback(() => fetchEntries(page, type), [fetchEntries, page, type]);

  const setPage = useCallback(
    (targetPage: number) => {
      if (targetPage < 1 || targetPage > pagination.totalPages) return;
      setPageState(targetPage);
    },
    [pagination.totalPages],
  );

  const setType = useCallback((value: FeedbackType | null) => {
    setTypeState(value);
    setPageState(1);
  }, []);

  return { entries, loading, error, retry, page, setPage, pagination, type, setType };
}
