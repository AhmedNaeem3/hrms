"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { createDepartment, updateDepartment } from "@/actions/departments";
import { FormField } from "@/components/shared/FormField";
import type { DepartmentFormDialogProps } from "@/types/department";
import {
  departmentSchema,
  type DepartmentFormValues,
  type DepartmentInput,
} from "@/utils/validations";

export function DepartmentFormDialog({
  open,
  department,
  onClose,
  onSaved,
}: DepartmentFormDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<DepartmentFormValues, unknown, DepartmentInput>({
    resolver: zodResolver(departmentSchema),
    defaultValues: { name: "", code: "", description: "" },
  });

  useEffect(() => {
    const dialogEl = dialogRef.current;
    if (!dialogEl) return;

    if (open && !dialogEl.open) {
      reset({
        name: department?.name ?? "",
        code: department?.code ?? "",
        description: department?.description ?? "",
      });
      dialogEl.showModal();
    } else if (!open && dialogEl.open) {
      dialogEl.close();
    }
  }, [open, department, reset]);

  async function onSubmit(values: DepartmentInput) {
    const result = department
      ? await updateDepartment(department.id, values)
      : await createDepartment(values);

    if (!result.success) {
      if (result.fieldErrors) {
        for (const [field, messages] of Object.entries(result.fieldErrors)) {
          setError(field as keyof DepartmentInput, { message: messages[0] });
        }
      }
      toast.error(result.message);
      return;
    }

    toast.success(department ? "Department updated." : "Department created.");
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
          {department ? "Edit department" : "Add department"}
        </h2>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-4 flex flex-col gap-4">
        <FormField label="Name" htmlFor="department-name" error={errors.name?.message} required>
          <input
            id="department-name"
            required
            aria-describedby={errors.name ? "department-name-error" : undefined}
            className="h-11 w-full rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink"
            {...register("name")}
          />
        </FormField>

        <FormField label="Code" htmlFor="department-code" error={errors.code?.message}>
          <input
            id="department-code"
            aria-describedby={errors.code ? "department-code-error" : undefined}
            className="h-11 w-full rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink"
            {...register("code")}
          />
        </FormField>

        <FormField
          label="Description"
          htmlFor="department-description"
          error={errors.description?.message}
        >
          <textarea
            id="department-description"
            rows={3}
            aria-describedby={errors.description ? "department-description-error" : undefined}
            className="w-full rounded-none border border-hairline-strong bg-canvas px-3 py-2 text-body-md text-ink"
            {...register("description")}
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
