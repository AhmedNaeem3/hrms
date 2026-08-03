"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { createEmployee } from "@/actions/employees";
import { DepartmentSelector } from "@/components/shared/DepartmentSelector";
import { FormField } from "@/components/shared/FormField";
import { JobTitleSelector } from "@/components/shared/JobTitleSelector";
import { LocationSelector } from "@/components/shared/LocationSelector";
import { ManagerPicker } from "@/components/shared/ManagerPicker";
import { Select } from "@/components/shared/Select";
import { EMPLOYMENT_STATUS_LABELS, EMPLOYMENT_TYPE_LABELS } from "@/constants";
import type { EmploymentStatus, EmploymentType } from "@/enums";
import {
  createEmployeeSchema,
  type CreateEmployeeFormValues,
  type CreateEmployeeInput,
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

export function CreateEmployeeForm() {
  const router = useRouter();
  const [managerLabel, setManagerLabel] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreateEmployeeFormValues, unknown, CreateEmployeeInput>({
    resolver: zodResolver(createEmployeeSchema),
    defaultValues: {
      employeeNumber: "",
      firstName: "",
      lastName: "",
      preferredName: "",
      workEmail: "",
      workPhone: "",
      personalEmail: "",
      personalPhone: "",
      dateOfBirth: "",
      addressLine1: "",
      addressLine2: "",
      city: "",
      region: "",
      postalCode: "",
      countryCode: "",
      emergencyContactName: "",
      emergencyContactRelationship: "",
      emergencyContactPhone: "",
      departmentId: "",
      jobTitleId: "",
      managerEmployeeId: "",
      locationId: "",
      employmentType: "FULL_TIME",
      employmentStatus: "INVITED",
      joinDate: new Date().toISOString().slice(0, 10),
      probationEndDate: "",
      terminationDate: "",
      salary: "",
    },
  });

  async function onSubmit(values: CreateEmployeeInput) {
    const result = await createEmployee(values);

    if (!result.success) {
      if (result.fieldErrors) {
        for (const [field, messages] of Object.entries(result.fieldErrors)) {
          setError(field as keyof CreateEmployeeInput, { message: messages[0] });
        }
      }
      toast.error(result.message);
      return;
    }

    toast.success("Employee created.");
    router.push(`/people/${result.data?.id}`);
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-8">
      <fieldset className="flex flex-col gap-4 rounded-lg border border-hairline bg-canvas p-6">
        <legend className="px-1 text-heading-5 text-ink">Identity</legend>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="First name" htmlFor="firstName" error={errors.firstName?.message} required>
            <input id="firstName" required className={inputClassName} {...register("firstName")} />
          </FormField>
          <FormField label="Last name" htmlFor="lastName" error={errors.lastName?.message} required>
            <input id="lastName" required className={inputClassName} {...register("lastName")} />
          </FormField>
          <FormField label="Preferred name" htmlFor="preferredName" error={errors.preferredName?.message}>
            <input id="preferredName" className={inputClassName} {...register("preferredName")} />
          </FormField>
          <FormField
            label="Employee number"
            htmlFor="employeeNumber"
            error={errors.employeeNumber?.message}
            required
          >
            <input id="employeeNumber" required className={inputClassName} {...register("employeeNumber")} />
          </FormField>
          <FormField label="Work email" htmlFor="workEmail" error={errors.workEmail?.message} required>
            <input
              id="workEmail"
              type="email"
              required
              className={inputClassName}
              {...register("workEmail")}
            />
          </FormField>
          <FormField label="Work phone" htmlFor="workPhone" error={errors.workPhone?.message}>
            <input id="workPhone" className={inputClassName} {...register("workPhone")} />
          </FormField>
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-4 rounded-lg border border-hairline bg-canvas p-6">
        <legend className="px-1 text-heading-5 text-ink">Employment</legend>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
            <input id="probationEndDate" type="date" className={inputClassName} {...register("probationEndDate")} />
          </FormField>
          <FormField label="Salary" htmlFor="salary" error={errors.salary?.message}>
            <input id="salary" type="number" min={0} step="0.01" className={inputClassName} {...register("salary")} />
          </FormField>
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-4 rounded-lg border border-hairline bg-canvas p-6">
        <legend className="px-1 text-heading-5 text-ink">Personal</legend>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Personal email" htmlFor="personalEmail" error={errors.personalEmail?.message}>
            <input id="personalEmail" type="email" className={inputClassName} {...register("personalEmail")} />
          </FormField>
          <FormField label="Personal phone" htmlFor="personalPhone" error={errors.personalPhone?.message}>
            <input id="personalPhone" className={inputClassName} {...register("personalPhone")} />
          </FormField>
          <FormField label="Date of birth" htmlFor="dateOfBirth" error={errors.dateOfBirth?.message}>
            <input id="dateOfBirth" type="date" className={inputClassName} {...register("dateOfBirth")} />
          </FormField>
          <FormField label="Address line 1" htmlFor="addressLine1" error={errors.addressLine1?.message}>
            <input id="addressLine1" className={inputClassName} {...register("addressLine1")} />
          </FormField>
          <FormField label="Address line 2" htmlFor="addressLine2" error={errors.addressLine2?.message}>
            <input id="addressLine2" className={inputClassName} {...register("addressLine2")} />
          </FormField>
          <FormField label="City" htmlFor="city" error={errors.city?.message}>
            <input id="city" className={inputClassName} {...register("city")} />
          </FormField>
          <FormField label="State / region" htmlFor="region" error={errors.region?.message}>
            <input id="region" className={inputClassName} {...register("region")} />
          </FormField>
          <FormField label="Postal code" htmlFor="postalCode" error={errors.postalCode?.message}>
            <input id="postalCode" className={inputClassName} {...register("postalCode")} />
          </FormField>
          <FormField label="Country code" htmlFor="countryCode" error={errors.countryCode?.message}>
            <input
              id="countryCode"
              maxLength={2}
              placeholder="US"
              className={`${inputClassName} uppercase`}
              {...register("countryCode")}
            />
          </FormField>
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-4 rounded-lg border border-hairline bg-canvas p-6">
        <legend className="px-1 text-heading-5 text-ink">Emergency contact</legend>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            label="Contact name"
            htmlFor="emergencyContactName"
            error={errors.emergencyContactName?.message}
          >
            <input id="emergencyContactName" className={inputClassName} {...register("emergencyContactName")} />
          </FormField>
          <FormField
            label="Relationship"
            htmlFor="emergencyContactRelationship"
            error={errors.emergencyContactRelationship?.message}
          >
            <input
              id="emergencyContactRelationship"
              className={inputClassName}
              {...register("emergencyContactRelationship")}
            />
          </FormField>
          <FormField
            label="Contact phone"
            htmlFor="emergencyContactPhone"
            error={errors.emergencyContactPhone?.message}
          >
            <input id="emergencyContactPhone" className={inputClassName} {...register("emergencyContactPhone")} />
          </FormField>
        </div>
      </fieldset>

      <div className="flex justify-end gap-3">
        <button
          type="button"
          onClick={() => router.push("/people")}
          className="rounded-sm border border-hairline-strong px-4 py-2 text-button-md text-ink"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-sm bg-brand-green px-6 py-2 text-button-md text-on-primary disabled:opacity-60"
        >
          {isSubmitting ? "Creating…" : "Create employee"}
        </button>
      </div>
    </form>
  );
}
