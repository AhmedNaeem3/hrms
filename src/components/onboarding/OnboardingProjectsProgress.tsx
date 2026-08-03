"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { getOnboardingProjectsProgressAction } from "@/actions/onboarding";
import { EmployeeAvatar } from "@/components/shared/EmployeeAvatar";
import { ErrorState } from "@/components/shared/ErrorState";
import type { EmployeeOnboardingProgressListItem, OnboardingProjectProgressListItem, OnboardingProjectsProgressProps } from "@/types/onboarding";
import { canManageEmployees } from "@/utils/permissions";

import { EmployeeOnboardingTrendDrawer } from "./EmployeeOnboardingTrendDrawer";

function ProgressMeter({ percent, label }: { percent: number; label: string }) {
  return (
    <span
      role="progressbar"
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className="h-2 w-28 shrink-0 overflow-hidden rounded-full bg-brand-green-soft"
    >
      <span className="block h-full rounded-full bg-brand-green-mid" style={{ width: `${percent}%` }} />
    </span>
  );
}

export function OnboardingProjectsProgress({ viewerRole, initialProjects }: OnboardingProjectsProgressProps) {
  const canToggleScope = canManageEmployees(viewerRole);

  const [scope, setScope] = useState<"team" | "all">("team");
  const [projects, setProjects] = useState<OnboardingProjectProgressListItem[]>(initialProjects ?? []);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeOnboardingProgressListItem | null>(null);
  const skipNextFetch = useRef(initialProjects !== undefined);

  const load = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await getOnboardingProjectsProgressAction(scope);
      if (result.success && result.data) {
        setProjects(result.data);
      } else if (!result.success) {
        setLoadError(result.message);
      }
    } finally {
      setIsLoading(false);
    }
  }, [scope]);

  useEffect(() => {
    if (skipNextFetch.current) {
      skipNextFetch.current = false;
      return;
    }

    load();
  }, [load]);

  return (
    <div className="flex flex-col gap-4">
      {canToggleScope ? (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setScope("team")}
            className={`rounded-sm border px-3 py-1.5 text-button-md ${
              scope === "team" ? "border-ink text-ink" : "border-hairline-strong text-steel"
            }`}
          >
            My team
          </button>
          <button
            type="button"
            onClick={() => setScope("all")}
            className={`rounded-sm border px-3 py-1.5 text-button-md ${
              scope === "all" ? "border-ink text-ink" : "border-hairline-strong text-steel"
            }`}
          >
            All employees
          </button>
        </div>
      ) : null}

      {isLoading ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="h-16 animate-pulse rounded-sm bg-hairline-soft" />
          ))}
        </div>
      ) : loadError ? (
        <ErrorState
          description={loadError}
          action={
            <button
              type="button"
              onClick={load}
              className="rounded-sm border border-hairline-strong px-4 py-2 text-button-md text-ink"
            >
              Retry
            </button>
          }
        />
      ) : projects.length === 0 ? (
        <p className="text-body-sm text-steel">No onboarding projects to report on yet.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {projects.map((project) => (
            <details
              key={project.templateId ?? "unassigned"}
              className="group rounded-lg border border-hairline bg-canvas open:border-hairline-strong"
            >
              <summary className="flex cursor-pointer list-none items-center gap-4 px-5 py-4 [&::-webkit-details-marker]:hidden">
                <span className="flex-1">
                  <span className="block text-body-md font-medium text-ink">{project.templateName}</span>
                  <span className="block text-caption text-steel">
                    {project.totalEmployees} {project.totalEmployees === 1 ? "employee" : "employees"}
                  </span>
                </span>
                <span className="w-16 shrink-0 text-right text-body-sm text-steel">
                  {project.completedTasks}/{project.totalTasks}
                </span>
                <ProgressMeter percent={project.percentComplete} label={`${project.templateName} ${project.percentComplete}% complete`} />
                <span className="w-10 shrink-0 text-right text-body-sm font-medium text-ink">{project.percentComplete}%</span>
              </summary>

              <ul className="flex flex-col gap-1 border-t border-hairline-soft p-3">
                {project.employees.map((employee) => (
                  <li key={employee.employeeId}>
                    <button
                      type="button"
                      onClick={() => setSelectedEmployee(employee)}
                      className="flex w-full items-center gap-4 rounded-sm border border-transparent px-3 py-2 text-left transition-colors hover:border-hairline-strong"
                    >
                      <EmployeeAvatar
                        avatarUrl={employee.employeeAvatarUrl}
                        firstName={employee.employeeName.split(" ")[0] ?? ""}
                        lastName={employee.employeeName.split(" ").slice(1).join(" ")}
                        size="sm"
                      />
                      <span className="flex-1 truncate text-body-sm text-ink">{employee.employeeName}</span>
                      <span className="w-14 shrink-0 text-right text-body-sm text-steel">
                        {employee.completedTasks}/{employee.totalTasks}
                      </span>
                      <ProgressMeter
                        percent={employee.percentComplete}
                        label={`${employee.employeeName} onboarding ${employee.percentComplete}% complete`}
                      />
                      <span className="w-10 shrink-0 text-right text-body-sm font-medium text-ink">
                        {employee.percentComplete}%
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </div>
      )}

      <EmployeeOnboardingTrendDrawer
        open={selectedEmployee !== null}
        employee={selectedEmployee}
        onClose={() => setSelectedEmployee(null)}
      />
    </div>
  );
}
