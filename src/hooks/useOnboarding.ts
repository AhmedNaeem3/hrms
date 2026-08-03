"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { listEmployeeOnboardingTasksAction, listTeamOnboardingTasksAction } from "@/actions/onboarding";
import type { OnboardingTaskStatus } from "@/enums";
import type { EmployeeOnboardingTaskListItem } from "@/types/onboarding";


export function useEmployeeOnboardingTasks(employeeId: string, initialTasks?: EmployeeOnboardingTaskListItem[]) {
  const [tasks, setTasks] = useState<EmployeeOnboardingTaskListItem[]>(initialTasks ?? []);
  const [isLoading, setIsLoading] = useState(false);
  const skipNextFetch = useRef(initialTasks !== undefined);

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await listEmployeeOnboardingTasksAction(employeeId);
      if (result.success && result.data) {
        setTasks(result.data);
      }
    } finally {
      setIsLoading(false);
    }
  }, [employeeId]);

  useEffect(() => {
    if (skipNextFetch.current) {
      skipNextFetch.current = false;
      return;
    }
     
    load();
  }, [load]);

  return { tasks, isLoading, reload: load };
}

interface TeamOnboardingInitialData {
  items: EmployeeOnboardingTaskListItem[];
  totalCount: number;
  pageSize: number;
}

export function useTeamOnboardingTasks(initialData?: TeamOnboardingInitialData) {
  const [scope, setScopeState] = useState<"team" | "all">("team");
  const [status, setStatusState] = useState<OnboardingTaskStatus | "">("");
  const [items, setItems] = useState<EmployeeOnboardingTaskListItem[]>(initialData?.items ?? []);
  const [totalCount, setTotalCount] = useState(initialData?.totalCount ?? 0);
  const [pageSize, setPageSize] = useState(initialData?.pageSize ?? 20);
  const [page, setPageState] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const skipNextFetch = useRef(initialData !== undefined);

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await listTeamOnboardingTasksAction(page, scope, { status: status ? [status] : undefined });
      if (result.success && result.data) {
        setItems(result.data.items);
        setTotalCount(result.data.totalCount);
        setPageSize(result.data.pageSize);
      }
    } finally {
      setIsLoading(false);
    }
  }, [page, scope, status]);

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

  const setStatus = useCallback((value: OnboardingTaskStatus | "") => {
    setStatusState(value);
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
    status,
    setStatus,
    isLoading,
    reload: load,
  };
}
