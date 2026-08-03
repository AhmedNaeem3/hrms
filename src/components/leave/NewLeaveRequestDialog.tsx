"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { FileText, X } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { createLeaveRequest, uploadLeaveRequestAttachment } from "@/actions/leave";
import { FormField } from "@/components/shared/FormField";
import { Select } from "@/components/shared/Select";
import {
  ACCEPTED_LEAVE_ATTACHMENT_ACCEPT_ATTR,
  ACCEPTED_LEAVE_ATTACHMENT_MIME_TYPES,
  MAX_LEAVE_ATTACHMENT_FILE_BYTES,
} from "@/constants";
import type { NewLeaveRequestDialogProps } from "@/types/leave";
import {
  createLeaveRequestSchema,
  type CreateLeaveRequestFormValues,
  type CreateLeaveRequestInput,
} from "@/utils/validations";
import { calculateWorkingDays } from "@/utils/working-days";

export function NewLeaveRequestDialog({ open, leaveTypes, workingDays, onClose, onSaved }: NewLeaveRequestDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const attachmentInputId = useId();
  const attachmentInputRef = useRef<HTMLInputElement>(null);

  const [attachmentFiles, setAttachmentFiles] = useState<File[]>([]);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm<CreateLeaveRequestFormValues, unknown, CreateLeaveRequestInput>({
    resolver: zodResolver(createLeaveRequestSchema),
    defaultValues: { leaveTypeId: leaveTypes[0]?.id ?? "", startDate: "", endDate: "", reason: "" },
  });

  useEffect(() => {
    const dialogEl = dialogRef.current;
    if (!dialogEl) return;

    if (open && !dialogEl.open) {
      reset({ leaveTypeId: leaveTypes[0]?.id ?? "", startDate: "", endDate: "", reason: "" });
      setAttachmentFiles([]);
      dialogEl.showModal();
    } else if (!open && dialogEl.open) {
      dialogEl.close();
    }
  }, [open, leaveTypes, reset]);

  function handleAttachmentChange(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";

    for (const file of files) {
      if (!ACCEPTED_LEAVE_ATTACHMENT_MIME_TYPES.includes(file.type as (typeof ACCEPTED_LEAVE_ATTACHMENT_MIME_TYPES)[number])) {
        toast.error(`${file.name}: unsupported file type. Use PNG, JPEG, WebP, or PDF.`);
        continue;
      }
      if (file.size > MAX_LEAVE_ATTACHMENT_FILE_BYTES) {
        toast.error(`${file.name}: file is too large. Max size is 5MB.`);
        continue;
      }
      setAttachmentFiles((prev) => [...prev, file]);
    }
  }

  function removeAttachment(index: number) {
    setAttachmentFiles((prev) => prev.filter((_, i) => i !== index));
  }

  const startDate = useWatch({ control, name: "startDate" });
  const endDate = useWatch({ control, name: "endDate" });

  const preview = useMemo(() => {
    if (!startDate || !endDate || endDate < startDate) return null;
    return calculateWorkingDays(startDate, endDate, workingDays);
  }, [startDate, endDate, workingDays]);

  async function onSubmit(values: CreateLeaveRequestInput) {
    const result = await createLeaveRequest(values);

    if (!result.success) {
      if (result.fieldErrors) {
        for (const [field, messages] of Object.entries(result.fieldErrors)) {
          setError(field as keyof CreateLeaveRequestInput, { message: messages[0] });
        }
      }
      toast.error(result.message);
      return;
    }

    toast.success("Leave request submitted.");

    if (attachmentFiles.length > 0 && result.data) {
      const requestId = result.data.id;
      const uploadResults = await Promise.all(
        attachmentFiles.map((file) => {
          const formData = new FormData();
          formData.set("file", file);
          return uploadLeaveRequestAttachment(requestId, formData);
        }),
      );

      const failedCount = uploadResults.filter((uploadResult) => !uploadResult.success).length;
      if (failedCount > 0) {
        toast.warning(
          failedCount === attachmentFiles.length
            ? "Request submitted, but the attachments could not be uploaded."
            : `Request submitted, but ${failedCount} attachment(s) could not be uploaded.`,
        );
      }
    }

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
          Request leave
        </h2>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-4 flex flex-col gap-4">
          <FormField label="Leave type" htmlFor="request-leave-type" error={errors.leaveTypeId?.message} required>
            <Controller
              control={control}
              name="leaveTypeId"
              render={({ field }) => (
                <Select
                  id="request-leave-type"
                  value={field.value}
                  onChange={field.onChange}
                  hasError={!!errors.leaveTypeId}
                  options={leaveTypes.map((lt) => ({ value: lt.id, label: lt.name }))}
                />
              )}
            />
          </FormField>

          <FormField label="Start date" htmlFor="request-start-date" error={errors.startDate?.message} required>
            <input
              id="request-start-date"
              type="date"
              aria-describedby={errors.startDate ? "request-start-date-error" : undefined}
              className="h-11 w-full rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink"
              {...register("startDate")}
            />
          </FormField>

          <FormField label="End date" htmlFor="request-end-date" error={errors.endDate?.message} required>
            <input
              id="request-end-date"
              type="date"
              aria-describedby={errors.endDate ? "request-end-date-error" : undefined}
              className="h-11 w-full rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink"
              {...register("endDate")}
            />
          </FormField>

          {preview !== null ? (
            <p className="text-body-sm text-steel">
              This request covers <span className="font-semibold text-ink">{preview}</span>{" "}
              {preview === 1 ? "working day" : "working days"}.
            </p>
          ) : null}

          <FormField label="Reason" htmlFor="request-reason" error={errors.reason?.message}>
            <textarea
              id="request-reason"
              rows={3}
              aria-describedby={errors.reason ? "request-reason-error" : undefined}
              className="w-full rounded-none border border-hairline-strong bg-canvas px-3 py-2 text-body-md text-ink"
              {...register("reason")}
            />
          </FormField>

          <div className="flex flex-col gap-1.5">
            <span className="text-body-sm font-medium text-ink">Attachments (optional)</span>
            <label
              htmlFor={attachmentInputId}
              className="w-fit cursor-pointer rounded-sm border border-hairline-strong px-4 py-2 text-button-md text-ink"
            >
              Add files
              <input
                ref={attachmentInputRef}
                id={attachmentInputId}
                type="file"
                multiple
                accept={ACCEPTED_LEAVE_ATTACHMENT_ACCEPT_ATTR}
                onChange={handleAttachmentChange}
                className="sr-only"
              />
            </label>
            {attachmentFiles.length > 0 ? (
              <ul className="flex flex-col gap-2">
                {attachmentFiles.map((file, index) => (
                  <li
                    key={`${file.name}-${index}`}
                    className="flex items-center justify-between gap-3 rounded-sm border border-hairline px-3 py-2"
                  >
                    <span className="flex items-center gap-2 text-body-sm text-ink">
                      <FileText aria-hidden="true" className="h-4 w-4 text-steel" />
                      {file.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeAttachment(index)}
                      aria-label={`Remove ${file.name}`}
                      className="flex h-7 w-7 items-center justify-center rounded-sm text-steel hover:bg-surface hover:text-ink"
                    >
                      <X aria-hidden="true" className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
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
              {isSubmitting ? "Submitting…" : "Submit request"}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
