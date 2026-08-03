"use client";

import { useEffect, useState } from "react";

import { getAdminHrDashboardAction, getEmployeeDashboardAction, getManagerDashboardAction } from "@/actions/dashboard";
import { AdminHrDashboard } from "@/components/dashboard/AdminHrDashboard";
import { EmployeeDashboard } from "@/components/dashboard/EmployeeDashboard";
import { ManagerDashboard } from "@/components/dashboard/ManagerDashboard";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import type { OrganizationRole } from "@/enums";
import type { AdminHrDashboardData, EmployeeDashboardData, ManagerDashboardData } from "@/types/dashboard";

interface DashboardSectionProps {
  role: OrganizationRole;
}

type DashboardData =
  | { kind: "adminHr"; data: AdminHrDashboardData }
  | { kind: "manager"; data: ManagerDashboardData }
  | { kind: "employee"; data: EmployeeDashboardData };

export function DashboardSection({ role }: DashboardSectionProps) {
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      if (role === "ADMIN" || role === "HR") {
        const data = await getAdminHrDashboardAction();
        if (!cancelled) setDashboard({ kind: "adminHr", data });
      } else if (role === "MANAGER") {
        const data = await getManagerDashboardAction();
        if (!cancelled) setDashboard({ kind: "manager", data });
      } else {
        const data = await getEmployeeDashboardAction();
        if (!cancelled) setDashboard({ kind: "employee", data });
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [role]);

  if (!dashboard) {
    return (
      <div className="flex flex-col gap-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <LoadingSkeleton key={index} variant="card" />
          ))}
        </div>
        <LoadingSkeleton variant="card" />
      </div>
    );
  }

  if (dashboard.kind === "adminHr") return <AdminHrDashboard data={dashboard.data} />;
  if (dashboard.kind === "manager") return <ManagerDashboard data={dashboard.data} />;
  return <EmployeeDashboard data={dashboard.data} />;
}
