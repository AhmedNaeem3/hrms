"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { createLeaveType, updateLeaveType } from "@/actions/leave";
import { FormField } from "@/components/shared/FormField";
import type { LeaveTypeFormDialogProps } from "@/types/leave";
import { leaveTypeSchema, type LeaveTypeFormValues, type LeaveTypeInput } from "@/utils/validations";

const DEFAULT_SWATCH_COLOR = "#73C41D";

export function LeaveTypeFormDialog({ open, leaveType, onClose, onSaved }: LeaveTypeFormDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LeaveTypeFormValues, unknown, LeaveTypeInput>({
    resolver: zodResolver(leaveTypeSchema),
    defaultValues: {
      name: "",
      description: "",
      color: "",
      defaultAnnualAllowance: 0,
      isPaid: true,
      requiresApproval: true,
      allowNegativeBalance: false,
    },
  });

  useEffect(() => {
    const dialogEl = dialogRef.current;
    if (!dialogEl) return;

    if (open && !dialogEl.open) {
      reset({
        name: leaveType?.name ?? "",
        description: leaveType?.description ?? "",
        color: leaveType?.color ?? "",
        defaultAnnualAllowance: leaveType?.default_annual_allowance ?? 0,
        isPaid: leaveType?.is_paid ?? true,
        requiresApproval: leaveType?.requires_approval ?? true,
        allowNegativeBalance: leaveType?.allow_negative_balance ?? false,
      });
      dialogEl.showModal();
    } else if (!open && dialogEl.open) {
      dialogEl.close();
    }
  }, [open, leaveType, reset]);

  async function onSubmit(values: LeaveTypeInput) {
    const result = leaveType ? await updateLeaveType(leaveType.id, values) : await createLeaveType(values);

    if (!result.success) {
      if (result.fieldErrors) {
        for (const [field, messages] of Object.entries(result.fieldErrors)) {
          setError(field as keyof LeaveTypeInput, { message: messages[0] });
        }
      }
      toast.error(result.message);
      return;
    }

    toast.success(leaveType ? "Leave type updated." : "Leave type created.");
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
          {leaveType ? "Edit leave type" : "Add leave type"}
        </h2>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-4 flex flex-col gap-4">
          <FormField label="Name" htmlFor="leave-type-name" error={errors.name?.message} required>
            <input
              id="leave-type-name"
              required
              aria-describedby={errors.name ? "leave-type-name-error" : undefined}
              className="h-11 w-full rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink"
              {...register("name")}
            />
          </FormField>

          <FormField label="Description" htmlFor="leave-type-description" error={errors.description?.message}>
            <textarea
              id="leave-type-description"
              rows={2}
              aria-describedby={errors.description ? "leave-type-description-error" : undefined}
              className="w-full rounded-none border border-hairline-strong bg-canvas px-3 py-2 text-body-md text-ink"
              {...register("description")}
            />
          </FormField>

          <FormField
            label="Default annual allowance (days)"
            htmlFor="leave-type-allowance"
            error={errors.defaultAnnualAllowance?.message}
          >
            <input
              id="leave-type-allowance"
              type="number"
              min={0}
              step="1"
              aria-describedby={errors.defaultAnnualAllowance ? "leave-type-allowance-error" : undefined}
              className="h-11 w-full rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink"
              {...register("defaultAnnualAllowance", { valueAsNumber: true })}
            />
          </FormField>

          <FormField label="Color" htmlFor="leave-type-color" error={errors.color?.message}>
            <Controller
              control={control}
              name="color"
              render={({ field }) => (
                <div className="flex items-center gap-3">
                  <label
                    htmlFor="leave-type-color"
                    className="relative flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-sm border border-hairline-strong"
                    style={field.value ? { backgroundColor: field.value } : undefined}
                  >
                    {!field.value ? <span className="text-caption text-steel">—</span> : null}
                    <input
                      id="leave-type-color"
                      type="color"
                      value={field.value || DEFAULT_SWATCH_COLOR}
                      onChange={(event) => field.onChange(event.target.value)}
                      aria-describedby={errors.color ? "leave-type-color-error" : undefined}
                      className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                    />
                  </label>
                  <span className="text-body-sm text-steel">{field.value || "No color selected"}</span>
                  {field.value ? (
                    <button
                      type="button"
                      onClick={() => field.onChange(null)}
                      className="text-body-sm text-steel underline underline-offset-2 hover:text-ink"
                    >
                      Clear
                    </button>
                  ) : null}
                </div>
              )}
            />
          </FormField>

          <div className="flex flex-col gap-3">
            <label className="flex items-center gap-2 text-body-sm text-ink">
              <input type="checkbox" className="h-4 w-4" {...register("isPaid")} />
              This is a paid leave type
            </label>
            <label className="flex items-center gap-2 text-body-sm text-ink">
              <input type="checkbox" className="h-4 w-4" {...register("requiresApproval")} />
              Requests require approval
            </label>
            <label className="flex items-center gap-2 text-body-sm text-ink">
              <input type="checkbox" className="h-4 w-4" {...register("allowNegativeBalance")} />
              Allow balance to go negative
            </label>
          </div>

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
