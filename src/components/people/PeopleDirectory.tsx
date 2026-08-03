"use client";

import { EmployeeDirectoryTable } from "@/components/people/EmployeeDirectoryTable";
import { EmployeeFilterBar } from "@/components/people/EmployeeFilterBar";
import { ErrorState } from "@/components/shared/ErrorState";
import { Pagination } from "@/components/shared/Pagination";
import { useEmployees } from "@/hooks/useEmployees";
import type { PeopleDirectoryProps } from "@/types/employee";

export function PeopleDirectory({ departments, locations, initialData }: PeopleDirectoryProps) {
  const state = useEmployees(initialData);

  return (
    <div className="flex flex-col gap-6">
      <EmployeeFilterBar departments={departments} locations={locations} state={state} />

      {state.error ? (
        <ErrorState
          description={state.error}
          action={
            <button
              type="button"
              onClick={state.retry}
              className="rounded-sm border border-hairline-strong px-4 py-2 text-button-md text-ink"
            >
              Try again
            </button>
          }
        />
      ) : (
        <EmployeeDirectoryTable employees={state.employees} isLoading={state.loading} />
      )}

      {state.error ? null : (
        <Pagination
          page={state.pagination.currentPage}
          pageSize={state.pagination.limit}
          totalCount={state.pagination.totalCount}
          onPageChange={state.setPage}
          itemLabel="Employees"
        />
      )}
    </div>
  );
}
