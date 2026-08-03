"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { updateEmployeePersonalAdmin, updateEmployeePersonalSelf } from "@/actions/employees";
import { FormField } from "@/components/shared/FormField";
import type {
  EmployeeDetail,
  EmployeePersonalDialogVariantProps,
  EmployeePersonalFormDialogProps,
} from "@/types/employee";
import {
  employeePersonalAdminSchema,
  employeePersonalSelfSchema,
  type EmployeePersonalAdminFormValues,
  type EmployeePersonalAdminInput,
  type EmployeePersonalSelfFormValues,
  type EmployeePersonalSelfInput,
} from "@/utils/validations";

const inputClassName =
  "h-11 w-full rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink";

export function EmployeePersonalFormDialog({
  open,
  employee,
  variant,
  onClose,
  onSaved,
}: EmployeePersonalFormDialogProps) {
  if (variant === "admin") {
    return <AdminPersonalDialog open={open} employee={employee} onClose={onClose} onSaved={onSaved} />;
  }
  return <SelfPersonalDialog open={open} employee={employee} onClose={onClose} onSaved={onSaved} />;
}

function AdminPersonalDialog({ open, employee, onClose, onSaved }: EmployeePersonalDialogVariantProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<EmployeePersonalAdminFormValues, unknown, EmployeePersonalAdminInput>({
    resolver: zodResolver(employeePersonalAdminSchema),
    defaultValues: buildAdminDefaultValues(employee),
  });

  useEffect(() => {
    const dialogEl = dialogRef.current;
    if (!dialogEl) return;

    if (open && !dialogEl.open) {
      reset(buildAdminDefaultValues(employee));
      dialogEl.showModal();
    } else if (!open && dialogEl.open) {
      dialogEl.close();
    }
  }, [open, employee, reset]);

  async function onSubmit(values: EmployeePersonalAdminInput) {
    const result = await updateEmployeePersonalAdmin(employee.id, values);

    if (!result.success) {
      if (result.fieldErrors) {
        for (const [field, messages] of Object.entries(result.fieldErrors)) {
          setError(field as keyof EmployeePersonalAdminInput, { message: messages[0] });
        }
      }
      toast.error(result.message);
      return;
    }

    toast.success("Personal details updated.");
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
          Edit personal details
        </h2>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-4 flex flex-col gap-4">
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
          <FormField label="Work email" htmlFor="workEmail" error={errors.workEmail?.message} required>
            <input id="workEmail" type="email" required className={inputClassName} {...register("workEmail")} />
          </FormField>
          <FormField label="Work phone" htmlFor="workPhone" error={errors.workPhone?.message}>
            <input id="workPhone" className={inputClassName} {...register("workPhone")} />
          </FormField>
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
          <FormField
            label="Emergency contact name"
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
            label="Emergency contact phone"
            htmlFor="emergencyContactPhone"
            error={errors.emergencyContactPhone?.message}
          >
            <input id="emergencyContactPhone" className={inputClassName} {...register("emergencyContactPhone")} />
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

function SelfPersonalDialog({ open, employee, onClose, onSaved }: EmployeePersonalDialogVariantProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<EmployeePersonalSelfFormValues, unknown, EmployeePersonalSelfInput>({
    resolver: zodResolver(employeePersonalSelfSchema),
    defaultValues: buildSelfDefaultValues(employee),
  });

  useEffect(() => {
    const dialogEl = dialogRef.current;
    if (!dialogEl) return;

    if (open && !dialogEl.open) {
      reset(buildSelfDefaultValues(employee));
      dialogEl.showModal();
    } else if (!open && dialogEl.open) {
      dialogEl.close();
    }
  }, [open, employee, reset]);

  async function onSubmit(values: EmployeePersonalSelfInput) {
    const result = await updateEmployeePersonalSelf(values);

    if (!result.success) {
      if (result.fieldErrors) {
        for (const [field, messages] of Object.entries(result.fieldErrors)) {
          setError(field as keyof EmployeePersonalSelfInput, { message: messages[0] });
        }
      }
      toast.error(result.message);
      return;
    }

    toast.success("Your profile has been updated.");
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
          Edit my details
        </h2>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-4 flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Preferred name" htmlFor="preferredName" error={errors.preferredName?.message}>
            <input id="preferredName" className={inputClassName} {...register("preferredName")} />
          </FormField>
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
          <FormField
            label="Emergency contact name"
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
            label="Emergency contact phone"
            htmlFor="emergencyContactPhone"
            error={errors.emergencyContactPhone?.message}
          >
            <input id="emergencyContactPhone" className={inputClassName} {...register("emergencyContactPhone")} />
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

function buildAdminDefaultValues(employee: EmployeeDetail): EmployeePersonalAdminFormValues {
  return {
    firstName: employee.firstName,
    lastName: employee.lastName,
    preferredName: employee.preferredName ?? "",
    workEmail: employee.workEmail,
    workPhone: employee.workPhone ?? "",
    personalEmail: employee.personalEmail ?? "",
    personalPhone: employee.personalPhone ?? "",
    dateOfBirth: employee.dateOfBirth ?? "",
    addressLine1: employee.addressLine1 ?? "",
    addressLine2: employee.addressLine2 ?? "",
    city: employee.city ?? "",
    region: employee.region ?? "",
    postalCode: employee.postalCode ?? "",
    countryCode: employee.countryCode ?? "",
    emergencyContactName: employee.emergencyContactName ?? "",
    emergencyContactRelationship: employee.emergencyContactRelationship ?? "",
    emergencyContactPhone: employee.emergencyContactPhone ?? "",
  };
}

function buildSelfDefaultValues(employee: EmployeeDetail): EmployeePersonalSelfFormValues {
  return {
    preferredName: employee.preferredName ?? "",
    personalEmail: employee.personalEmail ?? "",
    personalPhone: employee.personalPhone ?? "",
    dateOfBirth: employee.dateOfBirth ?? "",
    addressLine1: employee.addressLine1 ?? "",
    addressLine2: employee.addressLine2 ?? "",
    city: employee.city ?? "",
    region: employee.region ?? "",
    postalCode: employee.postalCode ?? "",
    countryCode: employee.countryCode ?? "",
    emergencyContactName: employee.emergencyContactName ?? "",
    emergencyContactRelationship: employee.emergencyContactRelationship ?? "",
    emergencyContactPhone: employee.emergencyContactPhone ?? "",
  };
}
