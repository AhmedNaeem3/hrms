"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { createLocation, updateLocation } from "@/actions/locations";
import { FormField } from "@/components/shared/FormField";
import { Select } from "@/components/shared/Select";
import type { LocationFormDialogProps } from "@/types/location";
import {
  locationSchema,
  type LocationFormValues,
  type LocationInput,
} from "@/utils/validations";

const timezones =
  typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : ["UTC"];
const TIMEZONE_OPTIONS = [
  { value: "", label: "Use company default" },
  ...timezones.map((tz) => ({ value: tz, label: tz })),
];

export function LocationFormDialog({ open, location, onClose, onSaved }: LocationFormDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LocationFormValues, unknown, LocationInput>({
    resolver: zodResolver(locationSchema),
    defaultValues: { name: "", address: "", city: "", countryCode: "", timezone: "" },
  });

  useEffect(() => {
    const dialogEl = dialogRef.current;
    if (!dialogEl) return;

    if (open && !dialogEl.open) {
      reset({
        name: location?.name ?? "",
        address: location?.address ?? "",
        city: location?.city ?? "",
        countryCode: location?.country_code ?? "",
        timezone: location?.timezone ?? "",
      });
      dialogEl.showModal();
    } else if (!open && dialogEl.open) {
      dialogEl.close();
    }
  }, [open, location, reset]);

  async function onSubmit(values: LocationInput) {
    const result = location
      ? await updateLocation(location.id, values)
      : await createLocation(values);

    if (!result.success) {
      if (result.fieldErrors) {
        for (const [field, messages] of Object.entries(result.fieldErrors)) {
          setError(field as keyof LocationInput, { message: messages[0] });
        }
      }
      toast.error(result.message);
      return;
    }

    toast.success(location ? "Location updated." : "Location created.");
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
          {location ? "Edit location" : "Add location"}
        </h2>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-4 flex flex-col gap-4">
        <FormField label="Name" htmlFor="location-name" error={errors.name?.message} required>
          <input
            id="location-name"
            required
            aria-describedby={errors.name ? "location-name-error" : undefined}
            className="h-11 w-full rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink"
            {...register("name")}
          />
        </FormField>

        <FormField label="Address" htmlFor="location-address" error={errors.address?.message}>
          <input
            id="location-address"
            aria-describedby={errors.address ? "location-address-error" : undefined}
            className="h-11 w-full rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink"
            {...register("address")}
          />
        </FormField>

        <FormField label="City" htmlFor="location-city" error={errors.city?.message}>
          <input
            id="location-city"
            aria-describedby={errors.city ? "location-city-error" : undefined}
            className="h-11 w-full rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink"
            {...register("city")}
          />
        </FormField>

        <FormField
          label="Country code"
          htmlFor="location-country"
          error={errors.countryCode?.message}
        >
          <input
            id="location-country"
            maxLength={2}
            placeholder="US"
            aria-describedby={errors.countryCode ? "location-country-error" : undefined}
            className="h-11 w-full rounded-none border border-hairline-strong bg-canvas px-3 text-body-md uppercase text-ink"
            {...register("countryCode")}
          />
        </FormField>

        <FormField label="Timezone" htmlFor="location-timezone" error={errors.timezone?.message}>
          <Controller
            control={control}
            name="timezone"
            render={({ field }) => (
              <Select
                id="location-timezone"
                value={field.value}
                onChange={field.onChange}
                hasError={!!errors.timezone}
                options={TIMEZONE_OPTIONS}
              />
            )}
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
