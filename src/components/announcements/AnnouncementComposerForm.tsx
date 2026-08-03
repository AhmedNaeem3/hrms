"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, Pencil } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { createAnnouncementAction, updateAnnouncementAction, uploadAnnouncementImageAction } from "@/actions/announcements";
import { DepartmentSelector } from "@/components/shared/DepartmentSelector";
import { FormField } from "@/components/shared/FormField";
import { LocationSelector } from "@/components/shared/LocationSelector";
import { RichTextEditor } from "@/components/shared/RichTextEditor";
import { RichTextPreview } from "@/components/shared/RichTextPreview";
import { Select } from "@/components/shared/Select";
import { ANNOUNCEMENT_SCOPE_LABELS } from "@/constants";
import type { AnnouncementScope } from "@/enums";
import type { AnnouncementComposerFormProps } from "@/types/announcement";
import { toDatetimeLocalInputValue } from "@/utils/format-datetime";
import { announcementSchema, type AnnouncementFormValues, type AnnouncementInput } from "@/utils/validations";

const SCOPE_OPTIONS = (Object.keys(ANNOUNCEMENT_SCOPE_LABELS) as AnnouncementScope[]).map((scope) => ({
  value: scope,
  label: ANNOUNCEMENT_SCOPE_LABELS[scope],
}));

const inputClassName = "h-11 w-full rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink";

export function AnnouncementComposerForm({ mode, announcement, organizationTimezone }: AnnouncementComposerFormProps) {
  const router = useRouter();
  const [bodyViewMode, setBodyViewMode] = useState<"write" | "preview">("write");

  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<AnnouncementFormValues, unknown, AnnouncementInput>({
    resolver: zodResolver(announcementSchema),
    defaultValues: {
      title: announcement?.title ?? "",
      body: announcement?.body ?? "",
      visibilityScope: announcement?.visibilityScope ?? "ORGANIZATION",
      departmentId: announcement?.departmentId ?? "",
      locationId: announcement?.locationId ?? "",
      expiresAt: announcement?.expiresAt ? toDatetimeLocalInputValue(announcement.expiresAt, organizationTimezone) : "",
    },
  });

  const visibilityScope = watch("visibilityScope");

  async function onSubmit(values: AnnouncementInput) {
    const result =
      mode === "create" ? await createAnnouncementAction(values) : await updateAnnouncementAction(announcement!.id, values);

    if (!result.success) {
      if (result.fieldErrors) {
        for (const [field, messages] of Object.entries(result.fieldErrors)) {
          setError(field as keyof AnnouncementInput, { message: messages[0] });
        }
      }
      toast.error(result.message);
      return;
    }

    toast.success(mode === "create" ? "Announcement created as a draft." : "Announcement updated.");
    const id = mode === "create" ? result.data?.id : announcement!.id;
    router.push(`/announcements/${id}`);
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-6">
      <fieldset className="flex flex-col gap-4 rounded-lg border border-hairline bg-canvas p-6">
        <legend className="px-1 text-heading-5 text-ink">Content</legend>

        <FormField label="Title" htmlFor="title" error={errors.title?.message} required>
          <input id="title" required className={inputClassName} {...register("title")} />
        </FormField>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="body" className="text-body-sm font-medium text-ink">
              Body
              <span aria-hidden="true" className="text-danger-text">
                {" "}
                *
              </span>
            </label>
            <button
              type="button"
              onClick={() => setBodyViewMode(bodyViewMode === "write" ? "preview" : "write")}
              aria-pressed={bodyViewMode === "preview"}
              className="flex h-8 items-center gap-1.5 rounded-sm px-2.5 text-caption font-semibold text-steel hover:bg-surface hover:text-ink"
            >
              {bodyViewMode === "write" ? (
                <>
                  <Eye aria-hidden="true" className="h-3.5 w-3.5" />
                  Preview
                </>
              ) : (
                <>
                  <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                  Write
                </>
              )}
            </button>
          </div>

          <Controller
            control={control}
            name="body"
            render={({ field }) => (
              <div className={bodyViewMode === "write" ? "" : "hidden"}>
                <RichTextEditor
                  id="body"
                  defaultValue={field.value}
                  onChange={field.onChange}
                  hasError={!!errors.body}
                  placeholder="Write your announcement…"
                  onUploadImage={async (file) => {
                    const formData = new FormData();
                    formData.append("file", file);
                    const result = await uploadAnnouncementImageAction(formData);
                    return result.success && result.data
                      ? { success: true, url: result.data.url }
                      : { success: false, message: !result.success ? result.message : undefined };
                  }}
                />
              </div>
            )}
          />
          {bodyViewMode === "preview" ? (
            <RichTextPreview
              html={watch("body")}
              className="min-h-60 rounded-none border border-hairline-strong bg-canvas px-3 py-3"
            />
          ) : null}

          {errors.body ? (
            <p role="alert" className="text-caption text-danger-text">
              {errors.body.message}
            </p>
          ) : null}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-4 rounded-lg border border-hairline bg-canvas p-6">
        <legend className="px-1 text-heading-5 text-ink">Audience</legend>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Visibility" htmlFor="visibilityScope" error={errors.visibilityScope?.message} required>
            <Controller
              control={control}
              name="visibilityScope"
              render={({ field }) => (
                <Select
                  id="visibilityScope"
                  value={field.value}
                  onChange={(value) => {
                    field.onChange(value);
                    if (value !== "DEPARTMENT") setValue("departmentId", "");
                    if (value !== "LOCATION") setValue("locationId", "");
                  }}
                  hasError={!!errors.visibilityScope}
                  options={SCOPE_OPTIONS}
                />
              )}
            />
          </FormField>

          {visibilityScope === "DEPARTMENT" ? (
            <FormField label="Department" htmlFor="departmentId" error={errors.departmentId?.message} required>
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
          ) : null}

          {visibilityScope === "LOCATION" ? (
            <FormField label="Location" htmlFor="locationId" error={errors.locationId?.message} required>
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
          ) : null}

          <FormField label="Expires at" htmlFor="expiresAt" error={errors.expiresAt?.message}>
            <input id="expiresAt" type="datetime-local" className={inputClassName} {...register("expiresAt")} />
          </FormField>
        </div>
      </fieldset>

      <div className="flex justify-end gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          className="rounded-sm border border-hairline-strong px-4 py-2 text-button-md text-ink"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-sm bg-brand-green px-6 py-2 text-button-md text-on-primary disabled:opacity-60"
        >
          {isSubmitting ? "Saving…" : mode === "create" ? "Save as draft" : "Save changes"}
        </button>
      </div>
    </form>
  );
}
