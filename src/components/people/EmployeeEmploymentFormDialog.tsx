"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { updateEmployeeEmployment } from "@/actions/employees";
import { DepartmentSelector } from "@/components/shared/DepartmentSelector";
import { FormField } from "@/components/shared/FormField";
import { JobTitleSelector } from "@/components/shared/JobTitleSelector";
import { LocationSelector } from "@/components/shared/LocationSelector";
import { ManagerPicker } from "@/components/shared/ManagerPicker";
import { Select } from "@/components/shared/Select";
import { EMPLOYMENT_STATUS_LABELS, EMPLOYMENT_TYPE_LABELS } from "@/constants";
import type { EmploymentStatus, EmploymentType } from "@/enums";
import type { EmployeeDetail, EmployeeEmploymentFormDialogProps } from "@/types/employee";
import {
  employeeEmploymentSchema,
  type EmployeeEmploymentFormValues,
  type EmployeeEmploymentInput,
} from "@/utils/validations";

const EMPLOYMENT_TYPE_OPTIONS = (Object.keys(EMPLOYMENT_TYPE_LABELS) as EmploymentType[]).map((type) => ({
  value: type,
  label: EMPLOYMENT_TYPE_LABELS[type],
}));
const EMPLOYMENT_STATUS_OPTIONS = (Object.keys(EMPLOYMENT_STATUS_LABELS) as EmploymentStatus[]).map((status) => ({
  value: status,
  label: EMPLOYMENT_STATUS_LABELS[status],
}));

const inputClassName =
  "h-11 w-full rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink";

export function EmployeeEmploymentFormDialog({
  open,
  employee,
  onClose,
  onSaved,
}: EmployeeEmploymentFormDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [managerLabel, setManagerLabel] = useState<string | null>(employee.managerName);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<EmployeeEmploymentFormValues, unknown, EmployeeEmploymentInput>({
    resolver: zodResolver(employeeEmploymentSchema),
    defaultValues: buildDefaultValues(employee),
  });

  useEffect(() => {
    const dialogEl = dialogRef.current;
    if (!dialogEl) return;

    if (open && !dialogEl.open) {
      reset(buildDefaultValues(employee));
      setManagerLabel(employee.managerName);
      dialogEl.showModal();
    } else if (!open && dialogEl.open) {
      dialogEl.close();
    }
  }, [open, employee, reset]);

  async function onSubmit(values: EmployeeEmploymentInput) {
    const result = await updateEmployeeEmployment(employee.id, values);

    if (!result.success) {
      if (result.fieldErrors) {
        for (const [field, messages] of Object.entries(result.fieldErrors)) {
          setError(field as keyof EmployeeEmploymentInput, { message: messages[0] });
        }
      }
      toast.error(result.message);
      return;
    }

    toast.success("Employment details updated.");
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
      className="fixed inset-0 m-auto max-h-[90vh] w-[min(40rem,calc(100vw-2rem))] overflow-y-auto rounded-none border border-hairline bg-canvas p-0 shadow-xl backdrop:bg-ink/40"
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
          Edit employment details
        </h2>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-4 flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            label="Employee number"
            htmlFor="employeeNumber"
            error={errors.employeeNumber?.message}
            required
          >
            <input id="employeeNumber" required className={inputClassName} {...register("employeeNumber")} />
          </FormField>
          <FormField label="Department" htmlFor="departmentId" error={errors.departmentId?.message}>
            <Controller
              control={control}
              name="departmentId"
              render={({ field }) => (
                <DepartmentSelector
                  id="departmentId"
                  value={field.value || null}
                  onChange={(value) => field.onChange(value ?? "")}
                  hasError={!!errors.departmentId}
                />
              )}
            />
          </FormField>
          <FormField label="Job title" htmlFor="jobTitleId" error={errors.jobTitleId?.message}>
            <Controller
              control={control}
              name="jobTitleId"
              render={({ field }) => (
                <JobTitleSelector
                  id="jobTitleId"
                  value={field.value || null}
                  onChange={(value) => field.onChange(value ?? "")}
                  hasError={!!errors.jobTitleId}
                />
              )}
            />
          </FormField>
          <FormField label="Location" htmlFor="locationId" error={errors.locationId?.message}>
            <Controller
              control={control}
              name="locationId"
              render={({ field }) => (
                <LocationSelector
                  id="locationId"
                  value={field.value || null}
                  onChange={(value) => field.onChange(value ?? "")}
                  hasError={!!errors.locationId}
                />
              )}
            />
          </FormField>
          <FormField label="Manager" htmlFor="managerEmployeeId" error={errors.managerEmployeeId?.message}>
            <Controller
              control={control}
              name="managerEmployeeId"
              render={({ field }) => (
                <ManagerPicker
                  id="managerEmployeeId"
                  value={field.value || null}
                  label={managerLabel}
                  excludeEmployeeId={employee.id}
                  onChange={(value, label) => {
                    field.onChange(value ?? "");
                    setManagerLabel(label);
                  }}
                  hasError={!!errors.managerEmployeeId}
                />
              )}
            />
          </FormField>
          <FormField
            label="Employment type"
            htmlFor="employmentType"
            error={errors.employmentType?.message}
            required
          >
            <Controller
              control={control}
              name="employmentType"
              render={({ field }) => (
                <Select
                  id="employmentType"
                  value={field.value}
                  onChange={field.onChange}
                  hasError={!!errors.employmentType}
                  options={EMPLOYMENT_TYPE_OPTIONS}
                />
              )}
            />
          </FormField>
          <FormField
            label="Employment status"
            htmlFor="employmentStatus"
            error={errors.employmentStatus?.message}
            required
          >
            <Controller
              control={control}
              name="employmentStatus"
              render={({ field }) => (
                <Select
                  id="employmentStatus"
                  value={field.value}
                  onChange={field.onChange}
                  hasError={!!errors.employmentStatus}
                  options={EMPLOYMENT_STATUS_OPTIONS}
                />
              )}
            />
          </FormField>
          <FormField label="Join date" htmlFor="joinDate" error={errors.joinDate?.message} required>
            <input id="joinDate" type="date" required className={inputClassName} {...register("joinDate")} />
          </FormField>
          <FormField
            label="Probation end date"
            htmlFor="probationEndDate"
            error={errors.probationEndDate?.message}
          >
            <input
              id="probationEndDate"
              type="date"
              className={inputClassName}
              {...register("probationEndDate")}
            />
          </FormField>
          <FormField
            label="Termination date"
            htmlFor="terminationDate"
            error={errors.terminationDate?.message}
          >
            <input
              id="terminationDate"
              type="date"
              className={inputClassName}
              {...register("terminationDate")}
            />
          </FormField>
          <FormField label="Salary" htmlFor="salary" error={errors.salary?.message}>
            <input id="salary" type="number" min={0} step="0.01" className={inputClassName} {...register("salary")} />
          </FormField>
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

function buildDefaultValues(employee: EmployeeDetail): EmployeeEmploymentFormValues {
  return {
    employeeNumber: employee.employeeNumber,
    departmentId: employee.departmentId ?? "",
    jobTitleId: employee.jobTitleId ?? "",
    managerEmployeeId: employee.managerEmployeeId ?? "",
    locationId: employee.locationId ?? "",
    employmentType: employee.employmentType,
    employmentStatus: employee.employmentStatus,
    joinDate: employee.joinDate,
    probationEndDate: employee.probationEndDate ?? "",
    terminationDate: employee.terminationDate ?? "",
    salary: employee.salary != null ? String(employee.salary) : "",
  };
}
