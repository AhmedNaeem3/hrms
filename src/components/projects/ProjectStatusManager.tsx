"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useFieldArray, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { updateProjectStatusesAction } from "@/actions/projects";
import { Select } from "@/components/shared/Select";
import type { StatusTone } from "@/enums";
import type { ProjectStatusItem } from "@/types/project";
import { projectStatusListSchema } from "@/utils/validations";

const COLOR_OPTIONS: { value: StatusTone; label: string }[] = [
  { value: "neutral", label: "Neutral" },
  { value: "info", label: "Blue" },
  { value: "warning", label: "Amber" },
  { value: "danger", label: "Red" },
  { value: "success", label: "Green" },
];

const formSchema = z.object({ statuses: projectStatusListSchema });
type FormValues = z.infer<typeof formSchema>;

interface ProjectStatusManagerProps {
  projectId: string;
  initialStatuses: ProjectStatusItem[];
}

export function ProjectStatusManager({ projectId, initialStatuses }: ProjectStatusManagerProps) {
  const {
    control,
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      statuses: initialStatuses.map((status) => ({
        id: status.id,
        name: status.name,
        color: status.color,
        sortOrder: status.sortOrder,
        isDefault: status.isDefault,
        isTerminal: status.isTerminal,
        notifyManagerOnEnter: status.notifyManagerOnEnter,
      })),
    },
  });

  const { fields, append, remove, move } = useFieldArray({ control, name: "statuses" });
  const statusesErrors = errors.statuses;

  function setDefaultIndex(index: number) {
    fields.forEach((_, i) => setValue(`statuses.${i}.isDefault`, i === index));
  }

  async function onSubmit(values: FormValues) {
    const withOrder = values.statuses.map((status, index) => ({ ...status, sortOrder: index }));
    const result = await updateProjectStatusesAction(projectId, withOrder);

    if (!result.success) {
      toast.error(result.message);
      return;
    }

    toast.success("Status columns updated.");
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4 rounded-lg border border-hairline bg-canvas p-6">
      <div className="flex items-center justify-between">
        <h2 className="text-heading-5 text-ink">Status columns</h2>
        <button
          type="button"
          onClick={() =>
            append({ name: "", color: "neutral", sortOrder: fields.length, isDefault: false, isTerminal: false, notifyManagerOnEnter: false })
          }
          className="flex items-center gap-1.5 rounded-sm border border-hairline-strong px-3 py-1.5 text-caption font-semibold text-ink hover:bg-surface"
        >
          <Plus aria-hidden="true" className="h-3.5 w-3.5" />
          Add column
        </button>
      </div>

      {typeof statusesErrors?.message === "string" ? (
        <p role="alert" className="text-caption text-danger-text">
          {statusesErrors.message}
        </p>
      ) : null}

      <div className="flex flex-col gap-3">
        {fields.map((field, index) => {
          const isDefault = watch(`statuses.${index}.isDefault`);
          return (
            <div key={field.id} className="flex flex-col gap-3 rounded-sm border border-hairline-strong p-3 sm:flex-row sm:items-end">
              <div className="flex flex-1 flex-col gap-1.5">
                <label htmlFor={`status-name-${index}`} className="text-body-sm font-medium text-ink">
                  Name
                </label>
                <input
                  id={`status-name-${index}`}
                  className="h-11 w-full rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink"
                  {...register(`statuses.${index}.name`)}
                />
                {statusesErrors?.[index]?.name ? (
                  <p role="alert" className="text-caption text-danger-text">
                    {statusesErrors[index]?.name?.message}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-col gap-1.5 sm:w-40">
                <span className="text-body-sm font-medium text-ink">Color</span>
                <Select
                  id={`status-color-${index}`}
                  value={watch(`statuses.${index}.color`)}
                  onChange={(value) => setValue(`statuses.${index}.color`, value)}
                  options={COLOR_OPTIONS}
                />
              </div>

              <div className="flex flex-wrap items-center gap-4 sm:pb-2.5">
                <label className="flex items-center gap-1.5 text-caption text-ink">
                  <input type="radio" checked={isDefault} onChange={() => setDefaultIndex(index)} />
                  Default
                </label>
                <label className="flex items-center gap-1.5 text-caption text-ink">
                  <input type="checkbox" {...register(`statuses.${index}.isTerminal`)} />
                  Done column
                </label>
                <label className="flex items-center gap-1.5 text-caption text-ink">
                  <input type="checkbox" {...register(`statuses.${index}.notifyManagerOnEnter`)} />
                  Notify manager
                </label>
              </div>

              <div className="flex items-center gap-1 sm:pb-2.5">
                <button
                  type="button"
                  onClick={() => index > 0 && move(index, index - 1)}
                  disabled={index === 0}
                  aria-label="Move up"
                  className="flex h-8 w-8 items-center justify-center rounded-sm text-steel hover:bg-surface disabled:opacity-30"
                >
                  <ArrowUp aria-hidden="true" className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => index < fields.length - 1 && move(index, index + 1)}
                  disabled={index === fields.length - 1}
                  aria-label="Move down"
                  className="flex h-8 w-8 items-center justify-center rounded-sm text-steel hover:bg-surface disabled:opacity-30"
                >
                  <ArrowDown aria-hidden="true" className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => remove(index)}
                  disabled={fields.length <= 1}
                  aria-label="Remove column"
                  className="flex h-8 w-8 items-center justify-center rounded-sm text-steel hover:bg-surface hover:text-danger-text disabled:opacity-30"
                >
                  <Trash2 aria-hidden="true" className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-sm bg-brand-green px-6 py-2 text-button-md text-on-primary disabled:opacity-60"
        >
          {isSubmitting ? "Saving…" : "Save columns"}
        </button>
      </div>
    </form>
  );
}
