"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { listActiveFeedbackTagsAction, updateFeedbackEntryAction } from "@/actions/feedback";
import { FeedbackTagPicker } from "@/components/feedback/FeedbackTagPicker";
import { FormField } from "@/components/shared/FormField";
import { RichTextEditor } from "@/components/shared/RichTextEditor";
import { FEEDBACK_MAX_TAGS_PER_ENTRY } from "@/constants";
import type { FeedbackEntryDetail, FeedbackTagListItem } from "@/types/feedback";
import {
  updateFeedbackEntrySchema,
  type UpdateFeedbackEntryFormValues,
  type UpdateFeedbackEntryInput,
} from "@/utils/validations";

interface FeedbackEditFormProps {
  entry: FeedbackEntryDetail;
  onSaved: () => void;
  onCancel: () => void;
}

const inputClassName = "h-11 w-full rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink";

export function FeedbackEditForm({ entry, onSaved, onCancel }: FeedbackEditFormProps) {
  const [tags, setTags] = useState<FeedbackTagListItem[]>([]);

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
  } = useForm<UpdateFeedbackEntryFormValues, unknown, UpdateFeedbackEntryInput>({
    resolver: zodResolver(updateFeedbackEntrySchema),
    defaultValues: {
      tagIds: entry.tags.map((tag) => tag.id),
      messageBody: entry.messageBody,
      relatedReference: entry.relatedReference ?? "",
    },
  });

  async function onSubmit(values: UpdateFeedbackEntryInput) {
    const result = await updateFeedbackEntryAction(entry.id, values);

    if (!result.success) {
      if (result.fieldErrors) {
        for (const [field, messages] of Object.entries(result.fieldErrors)) {
          setError(field as keyof UpdateFeedbackEntryInput, { message: messages[0] });
        }
      }
      toast.error(result.message);
      return;
    }

    toast.success("Feedback updated.");
    onSaved();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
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
              toolbar="reduced"
            />
          )}
        />
      </FormField>

      <FormField label="Related goal or project (optional)" htmlFor="relatedReference" error={errors.relatedReference?.message}>
        <input id="relatedReference" className={inputClassName} {...register("relatedReference")} />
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
          {isSubmitting ? "Saving…" : "Save changes"}
        </button>
      </div>
    </form>
  );
}
