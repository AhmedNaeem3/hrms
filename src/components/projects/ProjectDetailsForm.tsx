"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { updateProjectAction } from "@/actions/projects";
import { EmployeeSelector } from "@/components/shared/EmployeeSelector";
import { FormField } from "@/components/shared/FormField";
import type { ProjectDetail } from "@/types/project";
import { updateProjectSchema, type UpdateProjectFormValues, type UpdateProjectInput } from "@/utils/validations";

const inputClassName = "h-11 w-full rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink";

interface ProjectDetailsFormProps {
  project: ProjectDetail;
}

export function ProjectDetailsForm({ project }: ProjectDetailsFormProps) {
  const [ownerLabel, setOwnerLabel] = useState<string | null>(project.ownerName);

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<UpdateProjectFormValues, unknown, UpdateProjectInput>({
    resolver: zodResolver(updateProjectSchema),
    defaultValues: {
      name: project.name,
      description: project.description ?? "",
      ownerEmployeeId: project.ownerEmployeeId,
      status: project.status,
    },
  });

  async function onSubmit(values: UpdateProjectInput) {
    const result = await updateProjectAction(project.id, values);

    if (!result.success) {
      if (result.fieldErrors) {
        for (const [field, messages] of Object.entries(result.fieldErrors)) {
          setError(field as keyof UpdateProjectInput, { message: messages[0] });
        }
      }
      toast.error(result.message);
      return;
    }

    toast.success("Project updated.");
  }

  if (!project.canManage) {
    return null;
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4 rounded-lg border border-hairline bg-canvas p-6">
      <h2 className="text-heading-5 text-ink">Project details</h2>

      <FormField label="Project name" htmlFor="name" error={errors.name?.message} required>
        <input id="name" required className={inputClassName} {...register("name")} />
      </FormField>

      <FormField label="Description" htmlFor="description" error={errors.description?.message}>
        <textarea
          id="description"
          rows={3}
          className="w-full rounded-none border border-hairline-strong bg-canvas px-3 py-2 text-body-md text-ink"
          {...register("description")}
        />
      </FormField>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField label="Owner" htmlFor="ownerEmployeeId" error={errors.ownerEmployeeId?.message}>
          <Controller
            control={control}
            name="ownerEmployeeId"
            render={({ field }) => (
              <EmployeeSelector
                id="ownerEmployeeId"
                value={field.value ?? null}
                label={ownerLabel}
                onChange={(value, label) => {
                  field.onChange(value);
                  setOwnerLabel(label);
                }}
                hasError={!!errors.ownerEmployeeId}
              />
            )}
          />
        </FormField>

        <FormField label="Status" htmlFor="status" error={errors.status?.message} required>
          <select id="status" className={inputClassName} {...register("status")}>
            <option value="ACTIVE">Active</option>
            <option value="ARCHIVED">Archived</option>
          </select>
        </FormField>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-sm bg-brand-green px-6 py-2 text-button-md text-on-primary disabled:opacity-60"
        >
          {isSubmitting ? "Saving…" : "Save changes"}
        </button>
      </div>
    </form>
  );
}
