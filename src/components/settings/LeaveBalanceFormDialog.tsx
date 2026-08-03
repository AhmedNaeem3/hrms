"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { upsertLeaveBalance } from "@/actions/leave";
import { EmployeeSelector } from "@/components/shared/EmployeeSelector";
import { FormField } from "@/components/shared/FormField";
import { Select } from "@/components/shared/Select";
import type { LeaveBalanceFormDialogProps } from "@/types/leave";
import {
  leaveBalanceAdjustSchema,
  type LeaveBalanceAdjustFormValues,
  type LeaveBalanceAdjustInput,
} from "@/utils/validations";

const CURRENT_YEAR = new Date().getFullYear();

export function LeaveBalanceFormDialog({ open, leaveTypes, onClose, onSaved }: LeaveBalanceFormDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [employeeLabel, setEmployeeLabel] = useState<string | null>(null);

  const {
    control,
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LeaveBalanceAdjustFormValues, unknown, LeaveBalanceAdjustInput>({
    resolver: zodResolver(leaveBalanceAdjustSchema),
    defaultValues: {
      employeeId: "",
      leaveTypeId: leaveTypes[0]?.id ?? "",
      year: CURRENT_YEAR,
      allocatedDays: 0,
      adjustmentDays: 0,
    },
  });

  useEffect(() => {
    const dialogEl = dialogRef.current;
    if (!dialogEl) return;

    if (open && !dialogEl.open) {
      setEmployeeLabel(null);
      reset({
        employeeId: "",
        leaveTypeId: leaveTypes[0]?.id ?? "",
        year: CURRENT_YEAR,
        allocatedDays: 0,
        adjustmentDays: 0,
      });
      dialogEl.showModal();
    } else if (!open && dialogEl.open) {
      dialogEl.close();
    }
  }, [open, leaveTypes, reset]);

  async function onSubmit(values: LeaveBalanceAdjustInput) {
    const result = await upsertLeaveBalance(values);

    if (!result.success) {
      if (result.fieldErrors) {
        for (const [field, messages] of Object.entries(result.fieldErrors)) {
          setError(field as keyof LeaveBalanceAdjustInput, { message: messages[0] });
        }
      }
      toast.error(result.message);
      return;
    }

    toast.success("Leave balance saved.");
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
          Adjust leave balance
        </h2>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-4 flex flex-col gap-4">
          <FormField label="Employee" htmlFor="balance-employee" error={errors.employeeId?.message} required>
            <Controller
              control={control}
              name="employeeId"
              render={({ field }) => (
                <EmployeeSelector
                  id="balance-employee"
                  value={field.value || null}
                  label={employeeLabel}
                  onChange={(value, label) => {
                    field.onChange(value ?? "");
                    setEmployeeLabel(label);
                  }}
                  hasError={!!errors.employeeId}
                />
              )}
            />
          </FormField>

          <FormField label="Leave type" htmlFor="balance-leave-type" error={errors.leaveTypeId?.message} required>
            <Controller
              control={control}
              name="leaveTypeId"
              render={({ field }) => (
                <Select
                  id="balance-leave-type"
                  value={field.value}
                  onChange={field.onChange}
                  options={leaveTypes.map((lt) => ({ value: lt.id, label: lt.name }))}
                />
              )}
            />
          </FormField>

          <FormField label="Year" htmlFor="balance-year" error={errors.year?.message} required>
            <input
              id="balance-year"
              type="number"
              step="1"
              aria-describedby={errors.year ? "balance-year-error" : undefined}
              className="h-11 w-full rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink"
              {...register("year", { valueAsNumber: true })}
            />
          </FormField>

          <FormField label="Allocated days" htmlFor="balance-allocated" error={errors.allocatedDays?.message} required>
            <input
              id="balance-allocated"
              type="number"
              min={0}
              step="0.5"
              aria-describedby={errors.allocatedDays ? "balance-allocated-error" : undefined}
              className="h-11 w-full rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink"
              {...register("allocatedDays", { valueAsNumber: true })}
            />
          </FormField>

          <FormField label="Adjustment days" htmlFor="balance-adjustment" error={errors.adjustmentDays?.message}>
            <input
              id="balance-adjustment"
              type="number"
              step="0.5"
              aria-describedby={errors.adjustmentDays ? "balance-adjustment-error" : undefined}
              className="h-11 w-full rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink"
              {...register("adjustmentDays", { valueAsNumber: true })}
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
