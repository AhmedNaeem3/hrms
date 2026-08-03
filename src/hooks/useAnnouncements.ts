"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { listAnnouncementsAction } from "@/actions/announcements";
import type { AnnouncementScope, AnnouncementStatus } from "@/enums";
import type { AnnouncementsPagination, UseAnnouncementsInitialData, UseAnnouncementsResult } from "@/types/announcement";

const DEFAULT_PAGINATION: AnnouncementsPagination = {
  totalCount: 0,
  totalPages: 0,
  currentPage: 1,
  limit: 10,
};

export function useAnnouncements(initialData?: UseAnnouncementsInitialData): UseAnnouncementsResult {
  const [announcements, setAnnouncements] = useState<UseAnnouncementsResult["announcements"]>(initialData?.items ?? []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPageState] = useState(1);
  const [pagination, setPagination] = useState<AnnouncementsPagination>(
    initialData
      ? {
          totalCount: initialData.totalCount,
          totalPages: Math.max(1, Math.ceil(initialData.totalCount / initialData.pageSize)),
          currentPage: 1,
          limit: initialData.pageSize,
        }
      : DEFAULT_PAGINATION,
  );
  const [status, setStatusState] = useState<AnnouncementStatus | null>(null);
  const [scope, setScopeState] = useState<AnnouncementScope | null>(null);
  const skipNextFetch = useRef(initialData !== undefined);

  const fetchAnnouncements = useCallback(
    async (targetPage: number, targetStatus: AnnouncementStatus | null, targetScope: AnnouncementScope | null) => {
      setLoading(true);
      try {
        const result = await listAnnouncementsAction(
          { status: targetStatus ?? undefined, scope: targetScope ?? undefined },
          targetPage,
        );

        if (result.success && result.data) {
          setError(null);
          setAnnouncements(result.data.items);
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
        console.error("Failed to fetch announcements:", caughtError);
        setError("Could not load announcements. Please try again.");
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (skipNextFetch.current) {
      skipNextFetch.current = false;
      return;
    }

    fetchAnnouncements(page, status, scope);
  }, [page, status, scope, fetchAnnouncements]);

  const retry = useCallback(() => {
    fetchAnnouncements(page, status, scope);
  }, [page, status, scope, fetchAnnouncements]);

  const setPage = useCallback(
    (targetPage: number) => {
      if (targetPage < 1 || targetPage > pagination.totalPages) return;
      setPageState(targetPage);
    },
    [pagination.totalPages],
  );

  const setStatus = useCallback((value: AnnouncementStatus | null) => {
    setStatusState(value);
    setPageState(1);
  }, []);

  const setScope = useCallback((value: AnnouncementScope | null) => {
    setScopeState(value);
    setPageState(1);
  }, []);

  return {
    announcements,
    loading,
    error,
    retry,
    page,
    setPage,
    pagination,
    status,
    setStatus,
    scope,
    setScope,
  };
}
