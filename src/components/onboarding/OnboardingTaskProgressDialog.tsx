"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { updateOnboardingTaskProgressAction } from "@/actions/onboarding";
import { FormField } from "@/components/shared/FormField";
import { Select } from "@/components/shared/Select";
import { ONBOARDING_TASK_STATUS_LABELS } from "@/constants";
import type { OnboardingTaskStatus } from "@/enums";
import type { OnboardingTaskProgressDialogProps } from "@/types/onboarding";
import {
  updateOnboardingTaskProgressSchema,
  type UpdateOnboardingTaskProgressFormValues,
  type UpdateOnboardingTaskProgressInput,
} from "@/utils/validations";

const STATUS_OPTIONS = (Object.entries(ONBOARDING_TASK_STATUS_LABELS) as [OnboardingTaskStatus, string][]).map(
  ([value, label]) => ({ value, label }),
);

export function OnboardingTaskProgressDialog({ open, task, onClose, onSaved }: OnboardingTaskProgressDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<UpdateOnboardingTaskProgressFormValues, unknown, UpdateOnboardingTaskProgressInput>({
    resolver: zodResolver(updateOnboardingTaskProgressSchema),
    defaultValues: { status: "TODO", progressPercent: 0, progressNote: "" },
  });

  const status = useWatch({ control, name: "status" });
  const progressPercent = useWatch({ control, name: "progressPercent" });
  const isCompleting = status === "COMPLETED";

  useEffect(() => {
    const dialogEl = dialogRef.current;
    if (!dialogEl) return;

    if (open && !dialogEl.open) {
      reset({
        status: task?.status ?? "TODO",
        progressPercent: task?.progressPercent ?? 0,
        progressNote: task?.progressNote ?? "",
      });
      dialogEl.showModal();
    } else if (!open && dialogEl.open) {
      dialogEl.close();
    }
  }, [open, task, reset]);

  useEffect(() => {
    if (isCompleting) setValue("progressPercent", 100);
  }, [isCompleting, setValue]);

  async function onSubmit(values: UpdateOnboardingTaskProgressInput) {
    if (!task) return;

    const result = await updateOnboardingTaskProgressAction(task.id, values);

    if (!result.success) {
      if (result.fieldErrors) {
        for (const [field, messages] of Object.entries(result.fieldErrors)) {
          setError(field as keyof UpdateOnboardingTaskProgressInput, { message: messages[0] });
        }
      }
      toast.error(result.message);
      return;
    }

    toast.success("Progress updated.");
    onSaved();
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
          {task?.title}
        </h2>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-4 flex flex-col gap-4">
          <FormField label="Status" htmlFor="task-progress-status" error={errors.status?.message} required>
            <Controller
              control={control}
              name="status"
              render={({ field }) => (
                <Select
                  id="task-progress-status"
                  value={field.value}
                  onChange={field.onChange}
                  options={STATUS_OPTIONS}
                  hasError={!!errors.status}
                />
              )}
            />
          </FormField>

          <FormField
            label={`Progress (${progressPercent ?? 0}%)`}
            htmlFor="task-progress-percent"
            error={errors.progressPercent?.message}
          >
            <input
              id="task-progress-percent"
              type="range"
              min={0}
              max={100}
              step={5}
              disabled={isCompleting}
              aria-describedby={errors.progressPercent ? "task-progress-percent-error" : undefined}
              className="w-full disabled:opacity-60"
              {...register("progressPercent", { valueAsNumber: true })}
            />
          </FormField>

          <FormField
            label="What have you done?"
            htmlFor="task-progress-note"
            error={errors.progressNote?.message}
          >
            <textarea
              id="task-progress-note"
              rows={3}
              placeholder="Briefly describe what's done and what's left…"
              aria-describedby={errors.progressNote ? "task-progress-note-error" : undefined}
              className="w-full rounded-none border border-hairline-strong bg-canvas px-3 py-2 text-body-md text-ink"
              {...register("progressNote")}
            />
          </FormField>

          <div className="mt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-sm border border-hairline-strong px-4 py-2 text-button-md text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-sm bg-brand-green px-4 py-2 text-button-md text-on-primary disabled:opacity-60"
            >
              {isSubmitting ? "Saving…" : "Save"}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
