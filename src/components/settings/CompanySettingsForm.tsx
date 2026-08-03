"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { updateCompanySettings, uploadCompanyLogo } from "@/actions/organization";
import { FileUploader } from "@/components/shared/FileUploader";
import { FormField } from "@/components/shared/FormField";
import { Select } from "@/components/shared/Select";
import { ACCEPTED_LOGO_ACCEPT_ATTR, MAX_LOGO_FILE_BYTES } from "@/constants";
import type { CompanySettingsFormProps } from "@/types/organization";
import {
  companySettingsSchema,
  type CompanySettingsFormValues,
  type CompanySettingsInput,
} from "@/utils/validations";
import { WEEKDAYS } from "@/utils/weekdays";

const timezones =
  typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : ["UTC"];
const TIMEZONE_OPTIONS = timezones.map((tz) => ({ value: tz, label: tz }));

export function CompanySettingsForm({ organization, logoUrl }: CompanySettingsFormProps) {
  const [logoPreview, setLogoPreview] = useState(logoUrl);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<CompanySettingsFormValues, unknown, CompanySettingsInput>({
    resolver: zodResolver(companySettingsSchema),
    defaultValues: {
      name: organization.name,
      email: organization.email ?? "",
      phone: organization.phone ?? "",
      website: organization.website ?? "",
      countryCode: organization.country_code ?? "",
      timezone: organization.timezone,
      workingDays: organization.working_days,
      defaultStartTime: organization.default_start_time ?? "",
      defaultEndTime: organization.default_end_time ?? "",
    },
  });

  async function onSubmit(values: CompanySettingsInput) {
    const result = await updateCompanySettings(values);

    if (!result.success) {
      if (result.fieldErrors) {
        for (const [field, messages] of Object.entries(result.fieldErrors)) {
          setError(field as keyof CompanySettingsInput, { message: messages[0] });
        }
      }
      toast.error(result.message);
      return;
    }

    toast.success("Company settings saved.");
  }

  async function handleLogoSelect(file: File | null) {
    if (!file) return;

    setIsUploadingLogo(true);
    const formData = new FormData();
    formData.set("logo", file);
    const result = await uploadCompanyLogo(formData);
    setIsUploadingLogo(false);

    if (!result.success) {
      toast.error(result.message);
      return;
    }

    setLogoPreview(URL.createObjectURL(file));
    toast.success("Logo updated.");
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="flex flex-col gap-6 rounded-lg border border-hairline bg-canvas p-6"
    >
      <FileUploader
        id="logo"
        label="Logo"
        accept={ACCEPTED_LOGO_ACCEPT_ATTR}
        maxSizeBytes={MAX_LOGO_FILE_BYTES}
        currentPreviewUrl={logoPreview}
        onFileSelect={handleLogoSelect}
      />
      {isUploadingLogo ? <p className="text-body-sm text-steel">Uploading…</p> : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField label="Company name" htmlFor="name" error={errors.name?.message} required>
          <input
            id="name"
            required
            aria-describedby={errors.name ? "name-error" : undefined}
            className="h-11 rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink"
            {...register("name")}
          />
        </FormField>

        <FormField label="Email" htmlFor="email" error={errors.email?.message}>
          <input
            id="email"
            type="email"
            aria-describedby={errors.email ? "email-error" : undefined}
            className="h-11 rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink"
            {...register("email")}
          />
        </FormField>

        <FormField label="Phone" htmlFor="phone" error={errors.phone?.message}>
          <input
            id="phone"
            aria-describedby={errors.phone ? "phone-error" : undefined}
            className="h-11 rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink"
            {...register("phone")}
          />
        </FormField>

        <FormField label="Website" htmlFor="website" error={errors.website?.message}>
          <input
            id="website"
            placeholder="https://"
            aria-describedby={errors.website ? "website-error" : undefined}
            className="h-11 rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink"
            {...register("website")}
          />
        </FormField>

        <FormField label="Country code" htmlFor="countryCode" error={errors.countryCode?.message}>
          <input
            id="countryCode"
            maxLength={2}
            placeholder="US"
            aria-describedby={errors.countryCode ? "countryCode-error" : undefined}
            className="h-11 rounded-none border border-hairline-strong bg-canvas px-3 text-body-md uppercase text-ink"
            {...register("countryCode")}
          />
        </FormField>

        <FormField label="Timezone" htmlFor="timezone" error={errors.timezone?.message} required>
          <Controller
            control={control}
            name="timezone"
            render={({ field }) => (
              <Select id="timezone" value={field.value} onChange={field.onChange} hasError={!!errors.timezone} options={TIMEZONE_OPTIONS} />
            )}
          />
        </FormField>

        <FormField
          label="Default start time"
          htmlFor="defaultStartTime"
          error={errors.defaultStartTime?.message}
        >
          <input
            id="defaultStartTime"
            type="time"
            aria-describedby={errors.defaultStartTime ? "defaultStartTime-error" : undefined}
            className="h-11 rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink"
            {...register("defaultStartTime")}
          />
        </FormField>

        <FormField
          label="Default end time"
          htmlFor="defaultEndTime"
          error={errors.defaultEndTime?.message}
        >
          <input
            id="defaultEndTime"
            type="time"
            aria-describedby={errors.defaultEndTime ? "defaultEndTime-error" : undefined}
            className="h-11 rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink"
            {...register("defaultEndTime")}
          />
        </FormField>
      </div>

      <fieldset>
        <legend className="text-body-sm font-medium text-ink">Working days</legend>
        <Controller
          control={control}
          name="workingDays"
          render={({ field }) => (
            <div className="mt-2 flex flex-wrap gap-3">
              {WEEKDAYS.map((day) => {
                const checked = field.value.includes(day.value);
                return (
                  <label
                    key={day.value}
                    className="flex items-center gap-2 rounded-sm border border-hairline-strong px-3 py-2 text-body-sm text-ink"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(event) => {
                        const next = event.target.checked
                          ? [...field.value, day.value]
                          : field.value.filter((value) => value !== day.value);
                        field.onChange(next);
                      }}
                    />
                    {day.shortLabel}
                  </label>
                );
              })}
            </div>
          )}
        />
        {errors.workingDays ? (
          <p role="alert" className="mt-1 text-caption text-danger-text">
            {errors.workingDays.message}
          </p>
        ) : null}
      </fieldset>

      <div>
        <button
          type="submit"
          disabled={isSubmitting}
          className="h-11 rounded-sm bg-brand-green px-6 text-button-md text-on-primary disabled:opacity-60"
        >
          {isSubmitting ? "Saving…" : "Save changes"}
        </button>
      </div>
    </form>
  );
}
