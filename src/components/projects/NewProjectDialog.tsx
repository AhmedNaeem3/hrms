"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { createProjectAction } from "@/actions/projects";
import { TaskAssigneePicker } from "@/components/projects/TaskAssigneePicker";
import { EmployeeSelector } from "@/components/shared/EmployeeSelector";
import { FormField } from "@/components/shared/FormField";
import { createProjectSchema, type CreateProjectFormValues, type CreateProjectInput } from "@/utils/validations";

const DEFAULT_STATUS_TEMPLATE = [
  { name: "To do", color: "neutral" as const, sortOrder: 0, isDefault: true, isTerminal: false, notifyManagerOnEnter: false },
  { name: "In Progress", color: "info" as const, sortOrder: 1, isDefault: false, isTerminal: false, notifyManagerOnEnter: false },
  { name: "Done", color: "success" as const, sortOrder: 2, isDefault: false, isTerminal: true, notifyManagerOnEnter: false },
];

const inputClassName = "h-11 w-full rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink";

interface NewProjectDialogProps {
  open: boolean;
  onClose: () => void;
}

export function NewProjectDialog({ open, onClose }: NewProjectDialogProps) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [ownerLabel, setOwnerLabel] = useState<string | null>(null);
  const [memberIds, setMemberIds] = useState<string[]>([]);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreateProjectFormValues, unknown, CreateProjectInput>({
    resolver: zodResolver(createProjectSchema),
    defaultValues: { name: "", description: "", ownerEmployeeId: null, statuses: DEFAULT_STATUS_TEMPLATE, memberEmployeeIds: [] },
  });

  useEffect(() => {
    const dialogEl = dialogRef.current;
    if (!dialogEl) return;

    if (open && !dialogEl.open) {
      setOwnerLabel(null);
      setMemberIds([]);
      reset({ name: "", description: "", ownerEmployeeId: null, statuses: DEFAULT_STATUS_TEMPLATE, memberEmployeeIds: [] });
      dialogEl.showModal();
    } else if (!open && dialogEl.open) {
      dialogEl.close();
    }
  }, [open, reset]);

  async function onSubmit(values: CreateProjectInput) {
    const result = await createProjectAction({ ...values, memberEmployeeIds: memberIds });

    if (!result.success) {
      if (result.fieldErrors) {
        for (const [field, messages] of Object.entries(result.fieldErrors)) {
          setError(field as keyof CreateProjectInput, { message: messages[0] });
        }
      }
      toast.error(result.message);
      return;
    }

    toast.success("Project created.");
    onClose();
    router.push(`/projects/${result.data!.id}`);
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
      className="fixed inset-0 m-auto max-h-[90vh] w-[min(32rem,calc(100vw-2rem))] overflow-y-auto rounded-none border border-hairline bg-canvas p-0 shadow-xl backdrop:bg-ink/40"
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
          New project
        </h2>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-4 flex flex-col gap-4">
          <FormField label="Project name" htmlFor="name" error={errors.name?.message} required>
            <input id="name" required className={inputClassName} {...register("name")} />
          </FormField>

          <FormField label="Description" htmlFor="description" error={errors.description?.message}>
            <textarea
              id="description"
              rows={3}
              className="w-full rounded-none border border-hairline-strong bg-canvas px-3 py-2 text-body-md text-ink"
              {...register("description")}
            />
          </FormField>

          <FormField label="Owner" htmlFor="ownerEmployeeId" error={errors.ownerEmployeeId?.message}>
            <Controller
              control={control}
              name="ownerEmployeeId"
              render={({ field }) => (
                <EmployeeSelector
                  id="ownerEmployeeId"
                  value={field.value ?? null}
                  label={ownerLabel}
                  onChange={(value, label) => {
                    field.onChange(value);
                    setOwnerLabel(label);
                  }}
                  hasError={!!errors.ownerEmployeeId}
                  placeholder="Defaults to you"
                />
              )}
            />
          </FormField>

          <FormField label="Members" htmlFor="members">
            {open ? <TaskAssigneePicker selectedIds={memberIds} onChange={setMemberIds} /> : null}
          </FormField>
          <p className="-mt-2 text-caption text-steel">
            You&apos;re added automatically. Starts with a To do / In Progress / Done board — customize columns afterward from project settings.
          </p>

          <div className="mt-2 flex justify-end gap-3">
            <button type="button" onClick={onClose} className="rounded-sm border border-hairline-strong px-4 py-2 text-button-md text-ink">
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-sm bg-brand-green px-4 py-2 text-button-md text-on-primary disabled:opacity-60"
            >
              {isSubmitting ? "Creating…" : "Create project"}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
