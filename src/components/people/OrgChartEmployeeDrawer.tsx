"use client";

import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

import { Drawer } from "@/components/shared/Drawer";
import { EmployeeAvatar } from "@/components/shared/EmployeeAvatar";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { EMPLOYMENT_STATUS_LABELS, EMPLOYMENT_STATUS_TONE } from "@/constants";
import type { OrgChartEmployeeDrawerProps } from "@/types/employee";

export function OrgChartEmployeeDrawer({ employee, onClose }: OrgChartEmployeeDrawerProps) {
  return (
    <Drawer open={employee !== null} title="Employee" onClose={onClose} widthClassName="w-full max-w-sm">
      {employee ? (
        <div className="flex flex-col gap-6">
          <div className="flex items-center gap-4">
            <EmployeeAvatar
              avatarUrl={employee.avatarUrl}
              firstName={employee.firstName}
              lastName={employee.lastName}
              size="lg"
            />
            <div className="flex flex-col gap-1.5">
              <p className="text-heading-5 text-ink">
                {employee.preferredName ?? employee.firstName} {employee.lastName}
              </p>
              <StatusBadge
                label={EMPLOYMENT_STATUS_LABELS[employee.employmentStatus]}
                tone={EMPLOYMENT_STATUS_TONE[employee.employmentStatus]}
              />
            </div>
          </div>

          <dl className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <dt className="text-caption font-semibold uppercase tracking-wide text-steel">Job title</dt>
              <dd className="text-body-md text-ink">{employee.jobTitleName ?? "—"}</dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-caption font-semibold uppercase tracking-wide text-steel">Department</dt>
              <dd className="text-body-md text-ink">{employee.departmentName ?? "—"}</dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-caption font-semibold uppercase tracking-wide text-steel">Work email</dt>
              <dd className="text-body-md text-ink">{employee.workEmail}</dd>
            </div>
          </dl>

          <Link
            href={`/people/${employee.id}`}
            className="flex h-10 items-center justify-center gap-2 rounded-sm border border-hairline-strong text-button-md text-ink hover:bg-surface"
          >
            View full profile
            <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        </div>
      ) : null}
    </Drawer>
  );
}
