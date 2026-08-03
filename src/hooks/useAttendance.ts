"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { listMyAttendanceAction, listTeamAttendanceAction } from "@/actions/attendance";
import type { AttendanceStatus } from "@/enums";
import type { AttendanceEntryListItem, AttendanceEntryPageResult } from "@/types/attendance";


export function useMyAttendance(initialData?: AttendanceEntryPageResult) {
  const [items, setItems] = useState<AttendanceEntryListItem[]>(initialData?.items ?? []);
  const [totalCount, setTotalCount] = useState(initialData?.totalCount ?? 0);
  const [pageSize, setPageSize] = useState(initialData?.pageSize ?? 20);
  const [page, setPageState] = useState(1);
  const [dateFrom, setDateFromState] = useState("");
  const [dateTo, setDateToState] = useState("");
  const [status, setStatusState] = useState<AttendanceStatus | "">("");
  const [isLoading, setIsLoading] = useState(false);
  const skipNextFetch = useRef(initialData !== undefined);

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await listMyAttendanceAction(
        { dateFrom: dateFrom || undefined, dateTo: dateTo || undefined, status: status ? [status] : undefined },
        page,
      );
      if (result.success && result.data) {
        setItems(result.data.items);
        setTotalCount(result.data.totalCount);
        setPageSize(result.data.pageSize);
      }
    } finally {
      setIsLoading(false);
    }
  }, [page, dateFrom, dateTo, status]);

  useEffect(() => {
    if (skipNextFetch.current) {
      skipNextFetch.current = false;
      return;
    }
     
    load();
  }, [load]);

  const setPage = useCallback((targetPage: number) => setPageState(targetPage), []);

  const setDateFrom = useCallback((value: string) => {
    setDateFromState(value);
    setPageState(1);
  }, []);

  const setDateTo = useCallback((value: string) => {
    setDateToState(value);
    setPageState(1);
  }, []);

  const setStatus = useCallback((value: AttendanceStatus | "") => {
    setStatusState(value);
    setPageState(1);
  }, []);

  return {
    items,
    totalCount,
    pageSize,
    page,
    setPage,
    dateFrom,
    setDateFrom,
    dateTo,
    setDateTo,
    status,
    setStatus,
    isLoading,
    reload: load,
  };
}

export function useTeamAttendance(initialData?: AttendanceEntryPageResult) {
  const [scope, setScopeState] = useState<"team" | "all">("team");
  const [employeeId, setEmployeeIdState] = useState<string | null>(null);
  const [departmentId, setDepartmentIdState] = useState("");
  const [status, setStatusState] = useState<AttendanceStatus | "">("");
  const [dateFrom, setDateFromState] = useState("");
  const [dateTo, setDateToState] = useState("");
  const [items, setItems] = useState<AttendanceEntryListItem[]>(initialData?.items ?? []);
  const [totalCount, setTotalCount] = useState(initialData?.totalCount ?? 0);
  const [pageSize, setPageSize] = useState(initialData?.pageSize ?? 20);
  const [page, setPageState] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const skipNextFetch = useRef(initialData !== undefined);

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await listTeamAttendanceAction(page, scope, {
        employeeId: employeeId ?? undefined,
        departmentId: departmentId || undefined,
        status: status ? [status] : undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      });
      if (result.success && result.data) {
        setItems(result.data.items);
        setTotalCount(result.data.totalCount);
        setPageSize(result.data.pageSize);
      }
    } finally {
      setIsLoading(false);
    }
  }, [page, scope, employeeId, departmentId, status, dateFrom, dateTo]);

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

  const setEmployeeId = useCallback((value: string | null) => {
    setEmployeeIdState(value);
    setPageState(1);
  }, []);

  const setDepartmentId = useCallback((value: string) => {
    setDepartmentIdState(value);
    setPageState(1);
  }, []);

  const setStatus = useCallback((value: AttendanceStatus | "") => {
    setStatusState(value);
    setPageState(1);
  }, []);

  const setDateFrom = useCallback((value: string) => {
    setDateFromState(value);
    setPageState(1);
  }, []);

  const setDateTo = useCallback((value: string) => {
    setDateToState(value);
    setPageState(1);
  }, []);

  return {
    items,
    totalCount,
    pageSize,
    page,
    setPage,
    scope,
    setScope,
    employeeId,
    setEmployeeId,
    departmentId,
    setDepartmentId,
    status,
    setStatus,
    dateFrom,
    setDateFrom,
    dateTo,
    setDateTo,
    isLoading,
    reload: load,
  };
}
