"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { createOnboardingTemplateTask, updateOnboardingTemplateTask } from "@/actions/onboarding";
import { FormField } from "@/components/shared/FormField";
import { Select } from "@/components/shared/Select";
import type { OnboardingAssigneeType } from "@/enums";
import type { OnboardingTemplateTaskFormDialogProps } from "@/types/onboarding";
import {
  onboardingTemplateTaskSchema,
  type OnboardingTemplateTaskFormValues,
  type OnboardingTemplateTaskInput,
} from "@/utils/validations";

const ASSIGNEE_TYPE_OPTIONS: { value: OnboardingAssigneeType; label: string }[] = [
  { value: "EMPLOYEE", label: "Employee" },
  { value: "MANAGER", label: "Manager" },
  { value: "HR", label: "HR" },
];

export function OnboardingTemplateTaskFormDialog({
  open,
  templateId,
  task,
  onClose,
  onSaved,
}: OnboardingTemplateTaskFormDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<OnboardingTemplateTaskFormValues, unknown, OnboardingTemplateTaskInput>({
    resolver: zodResolver(onboardingTemplateTaskSchema),
    defaultValues: {
      title: "",
      description: "",
      dueDayOffset: 0,
      defaultAssigneeType: "EMPLOYEE",
      isRequired: true,
      sortOrder: 0,
    },
  });

  useEffect(() => {
    const dialogEl = dialogRef.current;
    if (!dialogEl) return;

    if (open && !dialogEl.open) {
      reset({
        title: task?.title ?? "",
        description: task?.description ?? "",
        dueDayOffset: task?.dueDayOffset ?? 0,
        defaultAssigneeType: task?.defaultAssigneeType ?? "EMPLOYEE",
        isRequired: task?.isRequired ?? true,
        sortOrder: task?.sortOrder ?? 0,
      });
      dialogEl.showModal();
    } else if (!open && dialogEl.open) {
      dialogEl.close();
    }
  }, [open, task, reset]);

  async function onSubmit(values: OnboardingTemplateTaskInput) {
    const result = task
      ? await updateOnboardingTemplateTask(task.id, values)
      : await createOnboardingTemplateTask(templateId, values);

    if (!result.success) {
      if (result.fieldErrors) {
        for (const [field, messages] of Object.entries(result.fieldErrors)) {
          setError(field as keyof OnboardingTemplateTaskInput, { message: messages[0] });
        }
      }
      toast.error(result.message);
      return;
    }

    toast.success(task ? "Task updated." : "Task added.");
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
          {task ? "Edit task" : "Add task"}
        </h2>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-4 flex flex-col gap-4">
          <FormField label="Title" htmlFor="template-task-title" error={errors.title?.message} required>
            <input
              id="template-task-title"
              required
              aria-describedby={errors.title ? "template-task-title-error" : undefined}
              className="h-11 w-full rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink"
              {...register("title")}
            />
          </FormField>

          <FormField label="Description" htmlFor="template-task-description" error={errors.description?.message}>
            <textarea
              id="template-task-description"
              rows={2}
              aria-describedby={errors.description ? "template-task-description-error" : undefined}
              className="w-full rounded-none border border-hairline-strong bg-canvas px-3 py-2 text-body-md text-ink"
              {...register("description")}
            />
          </FormField>

          <div className="grid grid-cols-2 gap-4">
            <FormField
              label="Due (days after join)"
              htmlFor="template-task-due-day-offset"
              error={errors.dueDayOffset?.message}
              required
            >
              <input
                id="template-task-due-day-offset"
                type="number"
                step="1"
                aria-describedby={errors.dueDayOffset ? "template-task-due-day-offset-error" : undefined}
                className="h-11 w-full rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink"
                {...register("dueDayOffset", { valueAsNumber: true })}
              />
            </FormField>

            <FormField label="Sort order" htmlFor="template-task-sort-order" error={errors.sortOrder?.message} required>
              <input
                id="template-task-sort-order"
                type="number"
                min={0}
                step="1"
                aria-describedby={errors.sortOrder ? "template-task-sort-order-error" : undefined}
                className="h-11 w-full rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink"
                {...register("sortOrder", { valueAsNumber: true })}
              />
            </FormField>
          </div>

          <FormField
            label="Assign to"
            htmlFor="template-task-assignee-type"
            error={errors.defaultAssigneeType?.message}
            required
          >
            <Controller
              control={control}
              name="defaultAssigneeType"
              render={({ field }) => (
                <Select
                  id="template-task-assignee-type"
                  value={field.value}
                  onChange={field.onChange}
                  options={ASSIGNEE_TYPE_OPTIONS}
                  hasError={!!errors.defaultAssigneeType}
                />
              )}
            />
          </FormField>

          <label className="flex items-center gap-2 text-body-sm text-ink">
            <input type="checkbox" className="h-4 w-4" {...register("isRequired")} />
            This task is required
          </label>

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
