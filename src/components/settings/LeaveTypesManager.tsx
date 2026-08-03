"use client";

import { Ban, Pencil, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { setLeaveTypeActive } from "@/actions/leave";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { StatusBadge } from "@/components/shared/StatusBadge";
import type { Database } from "@/types/database";
import type { LeaveTypesManagerProps } from "@/types/leave";

import { LeaveTypeFormDialog } from "./LeaveTypeFormDialog";

type LeaveTypeRow = Database["public"]["Tables"]["leave_types"]["Row"];

export function LeaveTypesManager({ leaveTypes }: LeaveTypesManagerProps) {
  const router = useRouter();
  const [editing, setEditing] = useState<LeaveTypeRow | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [pendingToggle, setPendingToggle] = useState<LeaveTypeRow | null>(null);
  const [isToggling, setIsToggling] = useState(false);

  function openCreate() {
    setEditing(null);
    setIsFormOpen(true);
  }

  function openEdit(leaveType: LeaveTypeRow) {
    setEditing(leaveType);
    setIsFormOpen(true);
  }

  async function handleToggleConfirm() {
    if (!pendingToggle) return;

    setIsToggling(true);
    const nextActive = !pendingToggle.is_active;
    const result = await setLeaveTypeActive(pendingToggle.id, nextActive);
    setIsToggling(false);
    setPendingToggle(null);

    if (!result.success) {
      toast.error(result.message);
      return;
    }

    toast.success(nextActive ? "Leave type reactivated." : "Leave type deactivated.");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={openCreate}
          className="h-10 rounded-sm bg-brand-green px-4 text-button-md text-on-primary"
        >
          Add leave type
        </button>
      </div>

      <div className="overflow-x-auto rounded-none border border-hairline">
        <table className="w-full text-left text-body-sm">
          <thead className="bg-hairline-soft text-caption font-semibold uppercase text-slate">
            <tr>
              <th scope="col" className="px-4 py-3">
                Name
              </th>
              <th scope="col" className="px-4 py-3">
                Default allowance
              </th>
              <th scope="col" className="px-4 py-3">
                Paid
              </th>
              <th scope="col" className="px-4 py-3">
                Approval required
              </th>
              <th scope="col" className="px-4 py-3">
                Status
              </th>
              <th scope="col" className="px-4 py-3 text-right">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline-soft">
            {leaveTypes.map((leaveType) => (
              <tr key={leaveType.id}>
                <td className="px-4 py-3 text-ink">{leaveType.name}</td>
                <td className="px-4 py-3 text-steel">{leaveType.default_annual_allowance} days</td>
                <td className="px-4 py-3 text-steel">{leaveType.is_paid ? "Yes" : "No"}</td>
                <td className="px-4 py-3 text-steel">{leaveType.requires_approval ? "Yes" : "No"}</td>
                <td className="px-4 py-3">
                  <StatusBadge
                    label={leaveType.is_active ? "Active" : "Inactive"}
                    tone={leaveType.is_active ? "success" : "neutral"}
                  />
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(leaveType)}
                      aria-label={`Edit ${leaveType.name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-sm text-brand-green-dark hover:bg-surface"
                    >
                      <Pencil aria-hidden="true" className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingToggle(leaveType)}
                      aria-label={leaveType.is_active ? `Deactivate ${leaveType.name}` : `Reactivate ${leaveType.name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-sm text-danger-text hover:bg-surface"
                    >
                      {leaveType.is_active ? (
                        <Ban aria-hidden="true" className="h-4 w-4" />
                      ) : (
                        <RotateCcw aria-hidden="true" className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {leaveTypes.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-steel">
                  No leave types yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <LeaveTypeFormDialog
        open={isFormOpen}
        leaveType={editing}
        onClose={() => setIsFormOpen(false)}
        onSaved={() => {
          setIsFormOpen(false);
          router.refresh();
        }}
      />

      <ConfirmDialog
        open={pendingToggle !== null}
        title={pendingToggle?.is_active ? "Deactivate leave type?" : "Reactivate leave type?"}
        description={
          pendingToggle?.is_active
            ? `"${pendingToggle.name}" will no longer be selectable for new leave requests. Existing requests are unaffected.`
            : `"${pendingToggle?.name}" will become selectable again.`
        }
        confirmLabel={pendingToggle?.is_active ? "Deactivate" : "Reactivate"}
        tone={pendingToggle?.is_active ? "danger" : "default"}
        isConfirming={isToggling}
        onConfirm={handleToggleConfirm}
        onCancel={() => setPendingToggle(null)}
      />
    </div>
  );
}
