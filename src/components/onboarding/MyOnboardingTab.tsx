"use client";

import { useEffect, useState } from "react";

import { getMyEmployeeIdAction } from "@/actions/onboarding";
import { EmployeeOnboardingTab } from "@/components/onboarding/EmployeeOnboardingTab";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import type { OrganizationRole } from "@/enums";

interface MyOnboardingTabProps {
  viewerRole: OrganizationRole;
}

export function MyOnboardingTab({ viewerRole }: MyOnboardingTabProps) {
  const [employeeId, setEmployeeId] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    getMyEmployeeIdAction().then((result) => {
      setEmployeeId(result.success ? (result.data ?? null) : null);
    });
  }, []);

  if (employeeId === null) {
    return null;
  }

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-heading-5 text-ink">My tasks</h2>
      {employeeId === undefined ? (
        <LoadingSkeleton variant="list" rows={4} />
      ) : (
        <EmployeeOnboardingTab
          employeeId={employeeId}
          viewerEmployeeId={employeeId}
          viewerRole={viewerRole}
          canAssignTemplate={false}
        />
      )}
    </section>
  );
}
