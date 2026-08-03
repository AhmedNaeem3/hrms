"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { upsertManualAttendanceEntry } from "@/actions/attendance";
import { EmployeeSelector } from "@/components/shared/EmployeeSelector";
import { FormField } from "@/components/shared/FormField";
import type { ManualAttendanceEntryDialogProps } from "@/types/attendance";
import { todayInTimezone, toTimeInputValue } from "@/utils/format-datetime";
import {
  manualAttendanceEntrySchema,
  type ManualAttendanceEntryFormValues,
  type ManualAttendanceEntryInput,
} from "@/utils/validations";

function buildDefaultValues(
  entry: ManualAttendanceEntryDialogProps["entry"],
  organizationTimezone: string,
): ManualAttendanceEntryFormValues {
  if (!entry) {
    return {
      employeeId: "",
      attendanceDate: todayInTimezone(organizationTimezone),
      clockInTime: "",
      clockOutTime: "",
      notes: "",
      editReason: "",
    };
  }

  return {
    employeeId: entry.employeeId,
    attendanceDate: entry.attendanceDate,
    clockInTime: entry.clockInAt ? toTimeInputValue(entry.clockInAt, organizationTimezone) : "",
    clockOutTime: entry.clockOutAt ? toTimeInputValue(entry.clockOutAt, organizationTimezone) : "",
    notes: entry.notes ?? "",
    editReason: "",
  };
}

export function ManualAttendanceEntryDialog({
  open,
  entry,
  organizationTimezone,
  onClose,
  onSaved,
}: ManualAttendanceEntryDialogProps) {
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
  } = useForm<ManualAttendanceEntryFormValues, unknown, ManualAttendanceEntryInput>({
    resolver: zodResolver(manualAttendanceEntrySchema),
    defaultValues: buildDefaultValues(entry, organizationTimezone),
  });

  useEffect(() => {
    const dialogEl = dialogRef.current;
    if (!dialogEl) return;

    if (open && !dialogEl.open) {
      setEmployeeLabel(entry?.employeeName ?? null);
      reset(buildDefaultValues(entry, organizationTimezone));
      dialogEl.showModal();
    } else if (!open && dialogEl.open) {
      dialogEl.close();
    }
  }, [open, entry, organizationTimezone, reset]);

  async function onSubmit(values: ManualAttendanceEntryInput) {
    const result = await upsertManualAttendanceEntry(entry?.id ?? null, values);

    if (!result.success) {
      if (result.fieldErrors) {
        for (const [field, messages] of Object.entries(result.fieldErrors)) {
          setError(field as keyof ManualAttendanceEntryInput, { message: messages[0] });
        }
      }
      toast.error(result.message);
      return;
    }

    toast.success(entry ? "Attendance entry updated." : "Attendance entry created.");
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
          {entry ? "Edit attendance entry" : "Add attendance entry"}
        </h2>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-4 flex flex-col gap-4">
          <FormField label="Employee" htmlFor="attendance-employee" error={errors.employeeId?.message} required>
            <Controller
              control={control}
              name="employeeId"
              render={({ field }) => (
                <EmployeeSelector
                  id="attendance-employee"
                  value={field.value || null}
                  label={employeeLabel}
                  onChange={(value, label) => {
                    field.onChange(value ?? "");
                    setEmployeeLabel(label);
                  }}
                  disabled={entry !== null}
                  hasError={!!errors.employeeId}
                />
              )}
            />
          </FormField>

          <FormField label="Date" htmlFor="attendance-date" error={errors.attendanceDate?.message} required>
            <input
              id="attendance-date"
              type="date"
              aria-describedby={errors.attendanceDate ? "attendance-date-error" : undefined}
              className="h-11 w-full rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink"
              {...register("attendanceDate")}
            />
          </FormField>

          <div className="grid grid-cols-2 gap-4">
            <FormField label="Clock in" htmlFor="attendance-clock-in" error={errors.clockInTime?.message} required>
              <input
                id="attendance-clock-in"
                type="time"
                aria-describedby={errors.clockInTime ? "attendance-clock-in-error" : undefined}
                className="h-11 w-full rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink"
                {...register("clockInTime")}
              />
            </FormField>

            <FormField label="Clock out" htmlFor="attendance-clock-out" error={errors.clockOutTime?.message}>
              <input
                id="attendance-clock-out"
                type="time"
                aria-describedby={errors.clockOutTime ? "attendance-clock-out-error" : undefined}
                className="h-11 w-full rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink"
                {...register("clockOutTime")}
              />
            </FormField>
          </div>

          <FormField label="Notes" htmlFor="attendance-notes" error={errors.notes?.message}>
            <textarea
              id="attendance-notes"
              rows={2}
              aria-describedby={errors.notes ? "attendance-notes-error" : undefined}
              className="w-full rounded-none border border-hairline-strong bg-canvas px-3 py-2 text-body-md text-ink"
              {...register("notes")}
            />
          </FormField>

          <FormField label="Reason for edit" htmlFor="attendance-edit-reason" error={errors.editReason?.message} required>
            <textarea
              id="attendance-edit-reason"
              rows={2}
              aria-describedby={errors.editReason ? "attendance-edit-reason-error" : undefined}
              className="w-full rounded-none border border-hairline-strong bg-canvas px-3 py-2 text-body-md text-ink"
              {...register("editReason")}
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
