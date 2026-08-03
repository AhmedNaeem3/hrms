"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { getWhoIsOutAction, listLeaveApprovalQueueAction, listMyLeaveRequestsAction } from "@/actions/leave";
import type { LeaveRequestListItem, LeaveRequestPageResult, WhoIsOutEntry } from "@/types/leave";


export function useMyLeaveRequests(initialData?: LeaveRequestPageResult) {
  const [items, setItems] = useState<LeaveRequestListItem[]>(initialData?.items ?? []);
  const [totalCount, setTotalCount] = useState(initialData?.totalCount ?? 0);
  const [pageSize, setPageSize] = useState(initialData?.pageSize ?? 20);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const skipNextFetch = useRef(initialData !== undefined);

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await listMyLeaveRequestsAction(page);
      if (result.success && result.data) {
        setItems(result.data.items);
        setTotalCount(result.data.totalCount);
        setPageSize(result.data.pageSize);
      }
    } finally {
      setIsLoading(false);
    }
  }, [page]);

  useEffect(() => {
    if (skipNextFetch.current) {
      skipNextFetch.current = false;
      return;
    }
     
    load();
  }, [load]);

  return { items, totalCount, pageSize, page, setPage, isLoading, reload: load };
}

export function useLeaveApprovalQueue(initialData?: LeaveRequestPageResult) {
  const [scope, setScopeState] = useState<"team" | "all">("team");
  const [items, setItems] = useState<LeaveRequestListItem[]>(initialData?.items ?? []);
  const [totalCount, setTotalCount] = useState(initialData?.totalCount ?? 0);
  const [pageSize, setPageSize] = useState(initialData?.pageSize ?? 20);
  const [page, setPageState] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const skipNextFetch = useRef(initialData !== undefined);

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await listLeaveApprovalQueueAction(page, scope);
      if (result.success && result.data) {
        setItems(result.data.items);
        setTotalCount(result.data.totalCount);
        setPageSize(result.data.pageSize);
      }
    } finally {
      setIsLoading(false);
    }
  }, [page, scope]);

  useEffect(() => {
    if (skipNextFetch.current) {
      skipNextFetch.current = false;
      return;
    }
     
    load();
  }, [load]);

  const setPage = useCallback((targetPage: number) => setPageState(targetPage), []);

  const setScope = useCallback((value: "team" | "all") => {
    setScopeState(value);
    setPageState(1);
  }, []);

  return { items, totalCount, pageSize, page, setPage, scope, setScope, isLoading, reload: load };
}

export function useWhoIsOut(initialEntries?: WhoIsOutEntry[]) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [entries, setEntries] = useState<WhoIsOutEntry[]>(initialEntries ?? []);
  const [isLoading, setIsLoading] = useState(false);
  const skipNextFetch = useRef(initialEntries !== undefined);

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await getWhoIsOutAction(year, month);
      if (result.success && result.data) {
        setEntries(result.data);
      }
    } finally {
      setIsLoading(false);
    }
  }, [year, month]);

  useEffect(() => {
    if (skipNextFetch.current) {
      skipNextFetch.current = false;
      return;
    }
     
    load();
  }, [load]);

  function goToPreviousMonth() {
    if (month === 1) {
      setMonth(12);
      setYear((y) => y - 1);
    } else {
      setMonth((m) => m - 1);
    }
  }

  function goToNextMonth() {
    if (month === 12) {
      setMonth(1);
      setYear((y) => y + 1);
    } else {
      setMonth((m) => m + 1);
    }
  }

  return { year, month, entries, isLoading, goToPreviousMonth, goToNextMonth };
}
