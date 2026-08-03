"use client";

import { useRouter } from "next/navigation";

import { DataTable } from "@/components/shared/DataTable";
import { EmployeeAvatar } from "@/components/shared/EmployeeAvatar";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { EMPLOYMENT_STATUS_LABELS, EMPLOYMENT_STATUS_TONE } from "@/constants";
import type { EmployeeDirectoryTableProps, EmployeeListItem } from "@/types/employee";
import type { DataTableColumn } from "@/types/ui";

export function EmployeeDirectoryTable({ employees, isLoading = false }: EmployeeDirectoryTableProps) {
  const router = useRouter();

  const columns: DataTableColumn<EmployeeListItem>[] = [
    {
      key: "name",
      header: "Name",
      render: (employee) => (
        <div className="flex items-center gap-3">
          <EmployeeAvatar
            avatarUrl={employee.avatarUrl}
            firstName={employee.firstName}
            lastName={employee.lastName}
            size="sm"
          />
          <div className="flex flex-col">
            <span className="font-medium text-ink">
              {employee.firstName} {employee.lastName}
            </span>
            <span className="text-caption text-steel">{employee.employeeNumber}</span>
          </div>
        </div>
      ),
    },
    {
      key: "jobTitle",
      header: "Job title",
      headerClassName: "hidden md:table-cell",
      cellClassName: "hidden md:table-cell text-steel",
      render: (employee) => employee.jobTitleName ?? "—",
    },
    {
      key: "department",
      header: "Department",
      headerClassName: "hidden md:table-cell",
      cellClassName: "hidden md:table-cell text-steel",
      render: (employee) => employee.departmentName ?? "—",
    },
    {
      key: "manager",
      header: "Manager",
      headerClassName: "hidden lg:table-cell",
      cellClassName: "hidden lg:table-cell text-steel",
      render: (employee) => employee.managerName ?? "—",
    },
    {
      key: "location",
      header: "Location",
      headerClassName: "hidden lg:table-cell",
      cellClassName: "hidden lg:table-cell text-steel",
      render: (employee) => employee.locationName ?? "—",
    },
    {
      key: "workEmail",
      header: "Work email",
      headerClassName: "hidden sm:table-cell",
      cellClassName: "hidden sm:table-cell text-steel",
      render: (employee) => employee.workEmail,
    },
    {
      key: "status",
      header: "Status",
      render: (employee) => (
        <StatusBadge
          label={EMPLOYMENT_STATUS_LABELS[employee.employmentStatus]}
          tone={EMPLOYMENT_STATUS_TONE[employee.employmentStatus]}
        />
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={employees}
      getRowKey={(employee) => employee.id}
      onRowClick={(employee) => router.push(`/people/${employee.id}`)}
      emptyMessage="No employees match your search."
      isLoading={isLoading}
    />
  );
}
