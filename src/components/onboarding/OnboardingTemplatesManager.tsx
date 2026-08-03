"use client";

import { Ban, ListChecks, Pencil, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { setOnboardingTemplateActive } from "@/actions/onboarding";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { StatusBadge } from "@/components/shared/StatusBadge";
import type { OnboardingTemplateListItem, OnboardingTemplatesManagerProps } from "@/types/onboarding";

import { ManageTemplateTasksDialog } from "./ManageTemplateTasksDialog";
import { OnboardingTemplateFormDialog } from "./OnboardingTemplateFormDialog";

export function OnboardingTemplatesManager({ templates }: OnboardingTemplatesManagerProps) {
  const router = useRouter();
  const [editing, setEditing] = useState<OnboardingTemplateListItem | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [managingTasksFor, setManagingTasksFor] = useState<OnboardingTemplateListItem | null>(null);
  const [pendingToggle, setPendingToggle] = useState<OnboardingTemplateListItem | null>(null);
  const [isToggling, setIsToggling] = useState(false);

  function openCreate() {
    setEditing(null);
    setIsFormOpen(true);
  }

  function openEdit(template: OnboardingTemplateListItem) {
    setEditing(template);
    setIsFormOpen(true);
  }

  async function handleToggleConfirm() {
    if (!pendingToggle) return;

    setIsToggling(true);
    const nextActive = !pendingToggle.isActive;
    const result = await setOnboardingTemplateActive(pendingToggle.id, nextActive);
    setIsToggling(false);
    setPendingToggle(null);

    if (!result.success) {
      toast.error(result.message);
      return;
    }

    toast.success(nextActive ? "Template reactivated." : "Template deactivated.");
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
          Add template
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
                Description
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
            {templates.map((template) => (
              <tr key={template.id}>
                <td className="px-4 py-3 text-ink">{template.name}</td>
                <td className="px-4 py-3 text-steel">{template.description ?? "—"}</td>
                <td className="px-4 py-3">
                  <StatusBadge
                    label={template.isActive ? "Active" : "Inactive"}
                    tone={template.isActive ? "success" : "neutral"}
                  />
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setManagingTasksFor(template)}
                      aria-label={`Manage tasks for ${template.name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-sm text-ink hover:bg-surface"
                    >
                      <ListChecks aria-hidden="true" className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(template)}
                      aria-label={`Edit ${template.name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-sm text-brand-green-dark hover:bg-surface"
                    >
                      <Pencil aria-hidden="true" className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingToggle(template)}
                      aria-label={template.isActive ? `Deactivate ${template.name}` : `Reactivate ${template.name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-sm text-danger-text hover:bg-surface"
                    >
                      {template.isActive ? (
                        <Ban aria-hidden="true" className="h-4 w-4" />
                      ) : (
                        <RotateCcw aria-hidden="true" className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {templates.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-steel">
                  No onboarding templates yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <OnboardingTemplateFormDialog
        open={isFormOpen}
        template={editing}
        onClose={() => setIsFormOpen(false)}
        onSaved={() => {
          setIsFormOpen(false);
          router.refresh();
        }}
      />

      <ManageTemplateTasksDialog
        open={managingTasksFor !== null}
        template={managingTasksFor}
        onClose={() => setManagingTasksFor(null)}
      />

      <ConfirmDialog
        open={pendingToggle !== null}
        title={pendingToggle?.isActive ? "Deactivate template?" : "Reactivate template?"}
        description={
          pendingToggle?.isActive
            ? `"${pendingToggle.name}" will no longer be assignable to employees. Employees already assigned this template keep their existing tasks.`
            : `"${pendingToggle?.name}" will become assignable again.`
        }
        confirmLabel={pendingToggle?.isActive ? "Deactivate" : "Reactivate"}
        tone={pendingToggle?.isActive ? "danger" : "default"}
        isConfirming={isToggling}
        onConfirm={handleToggleConfirm}
        onCancel={() => setPendingToggle(null)}
      />
    </div>
  );
}
