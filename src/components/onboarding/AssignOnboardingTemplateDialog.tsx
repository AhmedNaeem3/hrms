"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { toast } from "sonner";

import { assignOnboardingTemplateAction, listOnboardingTemplatesAction } from "@/actions/onboarding";
import { Select } from "@/components/shared/Select";
import type { AssignOnboardingTemplateDialogProps, OnboardingTemplateListItem } from "@/types/onboarding";

export function AssignOnboardingTemplateDialog({ open, employeeId, onClose, onAssigned }: AssignOnboardingTemplateDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  const [templates, setTemplates] = useState<OnboardingTemplateListItem[]>([]);
  const [templateId, setTemplateId] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isAssigning, setIsAssigning] = useState(false);

  useEffect(() => {
    const dialogEl = dialogRef.current;
    if (!dialogEl) return;

    if (open && !dialogEl.open) {
      dialogEl.showModal();
      setTemplateId("");
      setIsLoading(true);
      listOnboardingTemplatesAction()
        .then((result) => {
          if (result.success && result.data) {
            setTemplates(result.data.filter((template) => template.isActive));
          }
        })
        .finally(() => setIsLoading(false));
    } else if (!open && dialogEl.open) {
      dialogEl.close();
    }
  }, [open]);

  async function handleAssign() {
    if (!templateId) return;

    setIsAssigning(true);
    const result = await assignOnboardingTemplateAction(employeeId, templateId);
    setIsAssigning(false);

    if (!result.success) {
      toast.error(result.message);
      return;
    }

    toast.success(`Template assigned — ${result.data?.taskCount ?? 0} task(s) created.`);
    onAssigned();
  }

  return (
    <dialog
      ref={dialogRef}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
      aria-labelledby={titleId}
      className="fixed inset-0 m-auto max-h-[90vh] w-[min(28rem,calc(100vw-2rem))] overflow-y-auto rounded-none border border-hairline bg-canvas p-0 shadow-xl backdrop:bg-ink/40"
    >
      <div className="relative p-6">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-sm text-steel hover:bg-surface hover:text-ink"
        >
          <X aria-hidden="true" className="h-4 w-4" />
        </button>
        <h2 id={titleId} className="pr-8 text-heading-5 text-ink">
          Assign onboarding template
        </h2>

        <div className="mt-4 flex flex-col gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-body-sm font-medium text-ink">Template</span>
            <Select
              value={templateId}
              onChange={setTemplateId}
              disabled={isLoading}
              options={[
                { value: "", label: isLoading ? "Loading…" : "Select a template" },
                ...templates.map((template) => ({ value: template.id, label: template.name })),
              ]}
            />
          </label>

          {!isLoading && templates.length === 0 ? (
            <p className="text-body-sm text-steel">No active onboarding templates. Create one in Settings first.</p>
          ) : null}

          <div className="mt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-sm border border-hairline-strong px-4 py-2 text-button-md text-ink"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleAssign}
              disabled={!templateId || isAssigning}
              className="rounded-sm bg-brand-green px-4 py-2 text-button-md text-on-primary disabled:opacity-60"
            >
              {isAssigning ? "Assigning…" : "Assign"}
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
