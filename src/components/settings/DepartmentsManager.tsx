"use client";

import { Ban, Pencil, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { setDepartmentActive } from "@/actions/departments";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { StatusBadge } from "@/components/shared/StatusBadge";
import type { Database } from "@/types/database";
import type { DepartmentsManagerProps } from "@/types/department";

import { DepartmentFormDialog } from "./DepartmentFormDialog";

type DepartmentRow = Database["public"]["Tables"]["departments"]["Row"];

export function DepartmentsManager({ departments }: DepartmentsManagerProps) {
  const router = useRouter();
  const [editing, setEditing] = useState<DepartmentRow | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [pendingToggle, setPendingToggle] = useState<DepartmentRow | null>(null);
  const [isToggling, setIsToggling] = useState(false);

  function openCreate() {
    setEditing(null);
    setIsFormOpen(true);
  }

  function openEdit(department: DepartmentRow) {
    setEditing(department);
    setIsFormOpen(true);
  }

  async function handleToggleConfirm() {
    if (!pendingToggle) return;

    setIsToggling(true);
    const nextActive = !pendingToggle.is_active;
    const result = await setDepartmentActive(pendingToggle.id, nextActive);
    setIsToggling(false);
    setPendingToggle(null);

    if (!result.success) {
      toast.error(result.message);
      return;
    }

    toast.success(nextActive ? "Department reactivated." : "Department deactivated.");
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
          Add department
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
                Code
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
            {departments.map((department) => (
              <tr key={department.id}>
                <td className="px-4 py-3 text-ink">{department.name}</td>
                <td className="px-4 py-3 text-steel">{department.code ?? "—"}</td>
                <td className="px-4 py-3">
                  <StatusBadge
                    label={department.is_active ? "Active" : "Inactive"}
                    tone={department.is_active ? "success" : "neutral"}
                  />
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(department)}
                      aria-label={`Edit ${department.name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-sm text-brand-green-dark hover:bg-surface"
                    >
                      <Pencil aria-hidden="true" className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingToggle(department)}
                      aria-label={
                        department.is_active
                          ? `Deactivate ${department.name}`
                          : `Reactivate ${department.name}`
                      }
                      className="flex h-8 w-8 items-center justify-center rounded-sm text-danger-text hover:bg-surface"
                    >
                      {department.is_active ? (
                        <Ban aria-hidden="true" className="h-4 w-4" />
                      ) : (
                        <RotateCcw aria-hidden="true" className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {departments.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-steel">
                  No departments yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <DepartmentFormDialog
        open={isFormOpen}
        department={editing}
        onClose={() => setIsFormOpen(false)}
        onSaved={() => {
          setIsFormOpen(false);
          router.refresh();
        }}
      />

      <ConfirmDialog
        open={pendingToggle !== null}
        title={pendingToggle?.is_active ? "Deactivate department?" : "Reactivate department?"}
        description={
          pendingToggle?.is_active
            ? `"${pendingToggle.name}" will no longer be selectable for new employees. Existing employees keep their current assignment.`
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
