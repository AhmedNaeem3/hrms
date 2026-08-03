"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { bootstrapOrganization } from "@/actions/setup";
import { FormField } from "@/components/shared/FormField";
import { Select } from "@/components/shared/Select";
import { SETUP_ADMIN_TITLE_OTHER, SETUP_ADMIN_TITLE_PRESETS } from "@/constants";
import type { SetupFormProps } from "@/types/auth";
import {
  setupOrganizationSchema,
  type SetupOrganizationFormValues,
  type SetupOrganizationInput,
} from "@/utils/validations";

const inputClassName = "h-11 w-full rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink";

const TITLE_OPTIONS = SETUP_ADMIN_TITLE_PRESETS.map((preset) => ({
  value: preset,
  label: preset === SETUP_ADMIN_TITLE_OTHER ? "Other…" : preset,
}));

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function SetupForm({ token, organizationNameHint, emailHint }: SetupFormProps) {
  const [slugTouched, setSlugTouched] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<SetupOrganizationFormValues, unknown, SetupOrganizationInput>({
    resolver: zodResolver(setupOrganizationSchema),
    defaultValues: {
      organizationName: organizationNameHint ?? "",
      organizationSlug: organizationNameHint ? slugify(organizationNameHint) : "",
      adminFirstName: "",
      adminLastName: "",
      adminTitlePreset: "Founder",
      adminTitleCustom: "",
      adminEmail: emailHint ?? "",
      adminPassword: "",
      confirmPassword: "",
    },
  });

  const adminTitlePreset = watch("adminTitlePreset");

  function handleNameChange(event: React.ChangeEvent<HTMLInputElement>) {
    if (!slugTouched) {
      setValue("organizationSlug", slugify(event.target.value), { shouldValidate: false });
    }
  }

  async function onSubmit(values: SetupOrganizationInput) {
    const result = await bootstrapOrganization(token, values);

    if (!result.success) {
      if (result.fieldErrors) {
        for (const [field, messages] of Object.entries(result.fieldErrors)) {
          setError(field as keyof SetupOrganizationInput, { message: messages[0] });
        }
      }
      toast.error(result.message);
    }
  }

  return (
    <div className="rounded-lg border border-hairline bg-canvas p-8 shadow-sm">
      <h1 className="text-heading-4 text-ink">Set up your workspace</h1>
      <p className="mt-1 text-body-sm text-steel">
        This runs once, for the very first administrator. Everything here can be changed later in Settings.
      </p>

      <form className="mt-6 flex flex-col gap-5" onSubmit={handleSubmit(onSubmit)} noValidate>
        <div className="flex flex-col gap-4">
          <h2 className="text-body-sm font-semibold uppercase tracking-wide text-steel">Organization</h2>
          <FormField label="Organization name" htmlFor="organizationName" error={errors.organizationName?.message} required>
            <input
              id="organizationName"
              required
              className={inputClassName}
              {...register("organizationName", { onChange: handleNameChange })}
            />
          </FormField>
          <FormField
            label="Workspace URL"
            htmlFor="organizationSlug"
            error={errors.organizationSlug?.message}
            required
          >
            <input
              id="organizationSlug"
              required
              autoCapitalize="off"
              autoCorrect="off"
              className={inputClassName}
              {...register("organizationSlug", {
                onChange: () => setSlugTouched(true),
              })}
            />
          </FormField>
        </div>

        <div className="flex flex-col gap-4 border-t border-hairline pt-5">
          <h2 className="text-body-sm font-semibold uppercase tracking-wide text-steel">Your admin profile</h2>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="First name" htmlFor="adminFirstName" error={errors.adminFirstName?.message} required>
              <input id="adminFirstName" required className={inputClassName} {...register("adminFirstName")} />
            </FormField>
            <FormField label="Last name" htmlFor="adminLastName" error={errors.adminLastName?.message} required>
              <input id="adminLastName" required className={inputClassName} {...register("adminLastName")} />
            </FormField>
          </div>

          <FormField label="Title" htmlFor="adminTitlePreset" error={errors.adminTitlePreset?.message} required>
            <Controller
              control={control}
              name="adminTitlePreset"
              render={({ field }) => (
                <Select
                  id="adminTitlePreset"
                  value={field.value}
                  onChange={field.onChange}
                  hasError={!!errors.adminTitlePreset}
                  options={TITLE_OPTIONS}
                />
              )}
            />
          </FormField>

          {adminTitlePreset === SETUP_ADMIN_TITLE_OTHER ? (
            <FormField label="Custom title" htmlFor="adminTitleCustom" error={errors.adminTitleCustom?.message} required>
              <input
                id="adminTitleCustom"
                required
                placeholder="e.g. Chief Operating Officer"
                className={inputClassName}
                {...register("adminTitleCustom")}
              />
            </FormField>
          ) : null}

          <FormField label="Work email" htmlFor="adminEmail" error={errors.adminEmail?.message} required>
            <input
              id="adminEmail"
              type="email"
              autoComplete="email"
              required
              className={inputClassName}
              {...register("adminEmail")}
            />
          </FormField>

          <FormField label="Password" htmlFor="adminPassword" error={errors.adminPassword?.message} required>
            <input
              id="adminPassword"
              type="password"
              autoComplete="new-password"
              required
              className={inputClassName}
              {...register("adminPassword")}
            />
          </FormField>

          <FormField
            label="Confirm password"
            htmlFor="confirmPassword"
            error={errors.confirmPassword?.message}
            required
          >
            <input
              id="confirmPassword"
              type="password"
              autoComplete="new-password"
              required
              className={inputClassName}
              {...register("confirmPassword")}
            />
          </FormField>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-2 h-11 rounded-sm bg-brand-green text-button-md text-on-primary disabled:opacity-60"
        >
          {isSubmitting ? "Creating workspace…" : "Create workspace"}
        </button>
      </form>
    </div>
  );
}
