"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { createFeedbackEntryAction, listActiveFeedbackTagsAction } from "@/actions/feedback";
import { FeedbackTagPicker } from "@/components/feedback/FeedbackTagPicker";
import { EmployeeSelector } from "@/components/shared/EmployeeSelector";
import { FormField } from "@/components/shared/FormField";
import { RichTextEditor } from "@/components/shared/RichTextEditor";
import {
  FEEDBACK_MAX_TAGS_PER_ENTRY,
  FEEDBACK_TYPE_DESCRIPTIONS,
  FEEDBACK_TYPE_LABELS,
  FEEDBACK_VISIBILITY_DESCRIPTIONS,
  FEEDBACK_VISIBILITY_LABELS,
} from "@/constants";
import type { FeedbackType, FeedbackVisibility } from "@/enums";
import type { FeedbackTagListItem } from "@/types/feedback";
import { createFeedbackEntrySchema, type CreateFeedbackEntryFormValues, type CreateFeedbackEntryInput } from "@/utils/validations";

const TYPE_OPTIONS: FeedbackType[] = ["RECOGNITION", "CONSTRUCTIVE", "GENERAL"];
const VISIBILITY_OPTIONS: FeedbackVisibility[] = ["PUBLIC", "MANAGER_ONLY", "PRIVATE"];

const inputClassName = "h-11 w-full rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink";

function SegmentedOptionCards<T extends string>({
  name,
  options,
  value,
  onChange,
}: {
  name: string;
  options: { value: T; label: string; description: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={name} className="grid grid-cols-1 gap-2 sm:grid-cols-3">
      {options.map((option) => {
        const isSelected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={isSelected}
            onClick={() => onChange(option.value)}
            className={`flex flex-col gap-1 rounded-lg border p-3 text-left transition-colors ${
              isSelected ? "border-brand-green-dark bg-surface-feature" : "border-hairline hover:bg-surface"
            }`}
          >
            <span className={`text-body-sm font-semibold ${isSelected ? "text-brand-green-dark" : "text-ink"}`}>{option.label}</span>
            <span className="text-caption text-steel">{option.description}</span>
          </button>
        );
      })}
    </div>
  );
}

interface GiveFeedbackFormProps {
  defaultToEmployeeId?: string;
  defaultToEmployeeLabel?: string;
  onSaved: () => void;
  onCancel: () => void;
}

export function GiveFeedbackForm({ defaultToEmployeeId, defaultToEmployeeLabel, onSaved, onCancel }: GiveFeedbackFormProps) {
  const [tags, setTags] = useState<FeedbackTagListItem[]>([]);
  const [recipientLabel, setRecipientLabel] = useState<string | null>(defaultToEmployeeLabel ?? null);

  useEffect(() => {
    listActiveFeedbackTagsAction().then((result) => {
      if (result.success && result.data) setTags(result.data);
    });
  }, []);

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreateFeedbackEntryFormValues, unknown, CreateFeedbackEntryInput>({
    resolver: zodResolver(createFeedbackEntrySchema),
    defaultValues: {
      toEmployeeId: defaultToEmployeeId ?? "",
      feedbackType: "RECOGNITION",
      visibility: "PUBLIC",
      tagIds: [],
      messageBody: "",
      relatedReference: "",
    },
  });

  async function onSubmit(values: CreateFeedbackEntryInput) {
    const result = await createFeedbackEntryAction(values);

    if (!result.success) {
      if (result.fieldErrors) {
        for (const [field, messages] of Object.entries(result.fieldErrors)) {
          setError(field as keyof CreateFeedbackEntryInput, { message: messages[0] });
        }
      }
      toast.error(result.message);
      return;
    }

    toast.success("Feedback sent.");
    onSaved();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-6">
      <FormField label="Recipient" htmlFor="toEmployeeId" error={errors.toEmployeeId?.message} required>
        <Controller
          control={control}
          name="toEmployeeId"
          render={({ field }) => (
            <EmployeeSelector
              id="toEmployeeId"
              value={field.value || null}
              label={recipientLabel}
              onChange={(value, label) => {
                field.onChange(value ?? "");
                setRecipientLabel(label);
              }}
              hasError={!!errors.toEmployeeId}
              disabled={!!defaultToEmployeeId}
            />
          )}
        />
      </FormField>

      <FormField label="Type" htmlFor="feedbackType" error={errors.feedbackType?.message} required>
        <Controller
          control={control}
          name="feedbackType"
          render={({ field }) => (
            <SegmentedOptionCards
              name="Feedback type"
              value={field.value}
              onChange={field.onChange}
              options={TYPE_OPTIONS.map((type) => ({
                value: type,
                label: FEEDBACK_TYPE_LABELS[type],
                description: FEEDBACK_TYPE_DESCRIPTIONS[type],
              }))}
            />
          )}
        />
      </FormField>

      <FormField label="Visibility" htmlFor="visibility" error={errors.visibility?.message} required>
        <Controller
          control={control}
          name="visibility"
          render={({ field }) => (
            <SegmentedOptionCards
              name="Visibility"
              value={field.value}
              onChange={field.onChange}
              options={VISIBILITY_OPTIONS.map((visibility) => ({
                value: visibility,
                label: FEEDBACK_VISIBILITY_LABELS[visibility],
                description: FEEDBACK_VISIBILITY_DESCRIPTIONS[visibility],
              }))}
            />
          )}
        />
      </FormField>

      <FormField label="Tags" htmlFor="tagIds" error={errors.tagIds?.message}>
        <Controller
          control={control}
          name="tagIds"
          render={({ field }) => (
            <FeedbackTagPicker tags={tags} value={field.value} onChange={field.onChange} max={FEEDBACK_MAX_TAGS_PER_ENTRY} />
          )}
        />
      </FormField>

      <FormField label="Message" htmlFor="messageBody" error={errors.messageBody?.message} required>
        <Controller
          control={control}
          name="messageBody"
          render={({ field }) => (
            <RichTextEditor
              id="messageBody"
              defaultValue={field.value}
              onChange={field.onChange}
              hasError={!!errors.messageBody}
              placeholder="Share specific, actionable feedback…"
              toolbar="reduced"
            />
          )}
        />
      </FormField>

      <FormField label="Related goal or project (optional)" htmlFor="relatedReference" error={errors.relatedReference?.message}>
        <input
          id="relatedReference"
          className={inputClassName}
          placeholder="e.g. Q3 roadmap launch"
          {...register("relatedReference")}
        />
      </FormField>

      <div className="flex justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-sm border border-hairline-strong px-4 py-2 text-button-md text-ink"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-sm bg-brand-green px-6 py-2 text-button-md text-on-primary disabled:opacity-60"
        >
          {isSubmitting ? "Sending…" : "Send feedback"}
        </button>
      </div>
    </form>
  );
}
