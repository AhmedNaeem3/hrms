"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { deactivateEmployee, reactivateEmployee } from "@/actions/employees";
import { EmployeeEmploymentFormDialog } from "@/components/people/EmployeeEmploymentFormDialog";
import { EmployeePersonalFormDialog } from "@/components/people/EmployeePersonalFormDialog";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { PermissionGuard } from "@/components/shared/PermissionGuard";
import type { EmployeeProfileActionsProps } from "@/types/employee";
import { canManageEmployees } from "@/utils/permissions";

export function EmployeeProfileActions({ employee }: EmployeeProfileActionsProps) {
  const router = useRouter();
  const [isEmploymentOpen, setIsEmploymentOpen] = useState(false);
  const [isPersonalOpen, setIsPersonalOpen] = useState(false);
  const [isConfirmingStatus, setIsConfirmingStatus] = useState(false);
  const [isSubmittingStatus, setIsSubmittingStatus] = useState(false);

  const isDeactivated = employee.employmentStatus === "INACTIVE";

  async function handleStatusConfirm() {
    setIsSubmittingStatus(true);
    const result = isDeactivated
      ? await reactivateEmployee(employee.id)
      : await deactivateEmployee(employee.id);
    setIsSubmittingStatus(false);
    setIsConfirmingStatus(false);

    if (!result.success) {
      toast.error(result.message);
      return;
    }

    toast.success(isDeactivated ? "Employee reactivated." : "Employee deactivated.");
    router.refresh();
  }

  return (
    <div className="flex flex-wrap gap-3">
      {employee.visibility.canEditPersonalSelf ? (
        <button
          type="button"
          onClick={() => setIsPersonalOpen(true)}
          className="rounded-sm border border-hairline-strong px-4 py-2 text-button-md text-ink"
        >
          Edit my details
        </button>
      ) : null}

      <PermissionGuard allow={canManageEmployees}>
        <>
          <button
            type="button"
            onClick={() => setIsEmploymentOpen(true)}
            className="rounded-sm border border-hairline-strong px-4 py-2 text-button-md text-ink"
          >
            Edit employment
          </button>
          <button
            type="button"
            onClick={() => setIsPersonalOpen(true)}
            className="rounded-sm border border-hairline-strong px-4 py-2 text-button-md text-ink"
          >
            Edit personal details
          </button>
          <button
            type="button"
            onClick={() => setIsConfirmingStatus(true)}
            className="rounded-sm border border-hairline-strong px-4 py-2 text-button-md text-danger-text"
          >
            {isDeactivated ? "Reactivate" : "Deactivate"}
          </button>
        </>
      </PermissionGuard>

      <EmployeeEmploymentFormDialog
        open={isEmploymentOpen}
        employee={employee}
        onClose={() => setIsEmploymentOpen(false)}
        onSaved={() => {
          setIsEmploymentOpen(false);
          router.refresh();
        }}
      />

      <EmployeePersonalFormDialog
        open={isPersonalOpen}
        employee={employee}
        variant={employee.visibility.canEditPersonalAdmin ? "admin" : "self"}
        onClose={() => setIsPersonalOpen(false)}
        onSaved={() => {
          setIsPersonalOpen(false);
          router.refresh();
        }}
      />

      <ConfirmDialog
        open={isConfirmingStatus}
        title={isDeactivated ? "Reactivate employee?" : "Deactivate employee?"}
        description={
          isDeactivated
            ? `${employee.firstName} ${employee.lastName} will be marked active again.`
            : `${employee.firstName} ${employee.lastName} will be marked inactive and will lose organization access if their account is linked.`
        }
        confirmLabel={isDeactivated ? "Reactivate" : "Deactivate"}
        tone={isDeactivated ? "default" : "danger"}
        isConfirming={isSubmittingStatus}
        onConfirm={handleStatusConfirm}
        onCancel={() => setIsConfirmingStatus(false)}
      />
    </div>
  );
}
