"use client";

import { useCallback, useEffect, useState } from "react";

import { getEmployeeOnboardingTrendAction } from "@/actions/onboarding";
import { Drawer } from "@/components/shared/Drawer";
import { EmployeeAvatar } from "@/components/shared/EmployeeAvatar";
import type { EmployeeOnboardingTrendDrawerProps, OnboardingCompletionTrendPoint } from "@/types/onboarding";

import { OnboardingCompletionTrendChart } from "./OnboardingCompletionTrendChart";

function formatDayLabel(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function EmployeeOnboardingTrendDrawer({ open, employee, onClose }: EmployeeOnboardingTrendDrawerProps) {
  const [points, setPoints] = useState<OnboardingCompletionTrendPoint[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const load = useCallback(async () => {
    if (!employee) return;

    setIsLoading(true);
    try {
      const result = await getEmployeeOnboardingTrendAction(employee.employeeId);
      if (result.success && result.data) {
        setPoints(result.data);
      }
    } finally {
      setIsLoading(false);
    }
  }, [employee]);

  useEffect(() => {
    if (!open || !employee) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [open, employee, load]);

  return (
    <Drawer
      open={open}
      title={employee?.employeeName ?? "Employee progress"}
      description={employee ? `${employee.completedTasks}/${employee.totalTasks} tasks complete (${employee.percentComplete}%)` : undefined}
      onClose={onClose}
    >
      {employee ? (
        <div className="flex flex-col gap-6">
          <div className="flex items-center gap-3">
            <EmployeeAvatar
              avatarUrl={employee.employeeAvatarUrl}
              firstName={employee.employeeName.split(" ")[0] ?? ""}
              lastName={employee.employeeName.split(" ").slice(1).join(" ")}
              size="lg"
            />
            <span
              role="progressbar"
              aria-valuenow={employee.percentComplete}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`${employee.employeeName} onboarding ${employee.percentComplete}% complete`}
              className="h-2 flex-1 overflow-hidden rounded-full bg-brand-green-soft"
            >
              <span className="block h-full rounded-full bg-brand-green-mid" style={{ width: `${employee.percentComplete}%` }} />
            </span>
          </div>

          <OnboardingCompletionTrendChart points={points} isLoading={isLoading} />

          <div className="overflow-x-auto rounded-none border border-hairline">
            <table className="w-full text-left text-body-sm">
              <thead className="bg-hairline-soft text-caption font-semibold uppercase text-slate">
                <tr>
                  <th scope="col" className="px-4 py-2">
                    Date
                  </th>
                  <th scope="col" className="px-4 py-2">
                    Completed
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline-soft">
                {isLoading ? (
                  <tr>
                    <td colSpan={2} className="px-4 py-6 text-center text-steel">
                      Loading…
                    </td>
                  </tr>
                ) : (
                  points.map((point) => (
                    <tr key={point.date}>
                      <td className="px-4 py-2 text-ink">{formatDayLabel(point.date)}</td>
                      <td className="px-4 py-2 text-steel">{point.completedCount}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </Drawer>
  );
}
