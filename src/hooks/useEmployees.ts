"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { listEmployeesAction } from "@/actions/employees";
import type { EmploymentStatus } from "@/enums";
import type {
  EmployeeFilters,
  EmployeeListItem,
  EmployeesPagination,
  FetchEmployeesArgs,
  UseEmployeesInitialData,
  UseEmployeesResult,
} from "@/types/employee";

const DEFAULT_PAGINATION: EmployeesPagination = {
  totalCount: 0,
  totalPages: 0,
  currentPage: 1,
  limit: 20,
};

export function useEmployees(initialData?: UseEmployeesInitialData): UseEmployeesResult {
  const [employees, setEmployees] = useState<EmployeeListItem[]>(initialData?.items ?? []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPageState] = useState(1);
  const [search, setSearch] = useState("");
  const [pagination, setPagination] = useState<EmployeesPagination>(
    initialData
      ? {
          totalCount: initialData.totalCount,
          totalPages: Math.max(1, Math.ceil(initialData.totalCount / initialData.pageSize)),
          currentPage: 1,
          limit: initialData.pageSize,
        }
      : DEFAULT_PAGINATION,
  );
  const skipNextFetch = useRef(initialData !== undefined);

  const [departmentId, setDepartmentIdState] = useState<string | null>(null);
  const [locationId, setLocationIdState] = useState<string | null>(null);
  const [managerId, setManagerIdState] = useState<string | null>(null);
  const [managerLabel, setManagerLabel] = useState<string | null>(null);
  const [status, setStatusState] = useState<EmploymentStatus | null>(null);
  const [sort, setSortState] = useState<EmployeeFilters["sort"]>("name");
  const [dir, setDirState] = useState<EmployeeFilters["dir"]>("asc");
  const [hasSearched, setHasSearched] = useState(false);

  const fetchEmployees = useCallback(async (args: FetchEmployeesArgs) => {
    setLoading(true);
    try {
      const result = await listEmployeesAction(
        {
          q: args.searchQuery,
          departmentId: args.departmentId ?? undefined,
          locationId: args.locationId ?? undefined,
          managerId: args.managerId ?? undefined,
          status: args.status ?? undefined,
          sort: args.sort,
          dir: args.dir,
        },
        args.targetPage,
      );

      if (result.success && result.data) {
        setError(null);
        setEmployees(result.data.items);
        setPagination({
          totalCount: result.data.totalCount,
          totalPages: Math.max(1, Math.ceil(result.data.totalCount / result.data.pageSize)),
          currentPage: args.targetPage,
          limit: result.data.pageSize,
        });
      } else if (!result.success) {
        setError(result.message);
      }
    } catch (caughtError) {
      console.error("Failed to fetch employees:", caughtError);
      setError("Could not load employees. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (skipNextFetch.current) {
      skipNextFetch.current = false;
      return;
    }

    fetchEmployees({
      targetPage: page,
      searchQuery: search.trim() || undefined,
      departmentId,
      locationId,
      managerId,
      status,
      sort,
      dir,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, departmentId, locationId, managerId, status, sort, dir, fetchEmployees]);

  const retry = useCallback(() => {
    fetchEmployees({
      targetPage: page,
      searchQuery: search.trim() || undefined,
      departmentId,
      locationId,
      managerId,
      status,
      sort,
      dir,
    });
  }, [page, search, departmentId, locationId, managerId, status, sort, dir, fetchEmployees]);

  const handleSearch = useCallback(() => {
    setHasSearched(true);
    if (page === 1) {
      fetchEmployees({
        targetPage: 1,
        searchQuery: search.trim() || undefined,
        departmentId,
        locationId,
        managerId,
        status,
        sort,
        dir,
      });
    } else {
      setPageState(1);
    }
  }, [search, departmentId, locationId, managerId, status, sort, dir, page, fetchEmployees]);

  const handleClearSearch = useCallback(() => {
    setSearch("");
    setHasSearched(false);
    if (page === 1) {
      fetchEmployees({ targetPage: 1, departmentId, locationId, managerId, status, sort, dir });
    } else {
      setPageState(1);
    }
  }, [page, departmentId, locationId, managerId, status, sort, dir, fetchEmployees]);

  const setPage = useCallback(
    (targetPage: number) => {
      if (targetPage < 1 || targetPage > pagination.totalPages) return;
      setPageState(targetPage);
    },
    [pagination.totalPages],
  );

  const setDepartmentId = useCallback((value: string | null) => {
    setDepartmentIdState(value);
    setPageState(1);
  }, []);

  const setLocationId = useCallback((value: string | null) => {
    setLocationIdState(value);
    setPageState(1);
  }, []);

  const setManager = useCallback((value: string | null, label: string | null) => {
    setManagerIdState(value);
    setManagerLabel(label);
    setPageState(1);
  }, []);

  const setStatus = useCallback((value: EmploymentStatus | null) => {
    setStatusState(value);
    setPageState(1);
  }, []);

  const setSort = useCallback((nextSort: EmployeeFilters["sort"], nextDir: EmployeeFilters["dir"]) => {
    setSortState(nextSort);
    setDirState(nextDir);
    setPageState(1);
  }, []);

  return {
    employees,
    loading,
    error,
    retry,
    page,
    setPage,
    search,
    setSearch,
    pagination,
    departmentId,
    setDepartmentId,
    locationId,
    setLocationId,
    managerId,
    managerLabel,
    setManager,
    status,
    setStatus,
    sort,
    dir,
    setSort,
    handleSearch,
    handleClearSearch,
    hasSearched,
  };
}
