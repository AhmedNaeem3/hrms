"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { X } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { rejectLeaveRequest } from "@/actions/leave";
import { FormField } from "@/components/shared/FormField";
import type { RejectLeaveRequestDialogProps } from "@/types/leave";
import {
  rejectLeaveRequestSchema,
  type RejectLeaveRequestFormValues,
  type RejectLeaveRequestInput,
} from "@/utils/validations";

export function RejectLeaveRequestDialog({ open, requestId, onClose, onRejected }: RejectLeaveRequestDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<RejectLeaveRequestFormValues, unknown, RejectLeaveRequestInput>({
    resolver: zodResolver(rejectLeaveRequestSchema),
    defaultValues: { comment: "" },
  });

  useEffect(() => {
    const dialogEl = dialogRef.current;
    if (!dialogEl) return;

    if (open && !dialogEl.open) {
      reset({ comment: "" });
      dialogEl.showModal();
    } else if (!open && dialogEl.open) {
      dialogEl.close();
    }
  }, [open, reset]);

  async function onSubmit(values: RejectLeaveRequestInput) {
    if (!requestId) return;

    const result = await rejectLeaveRequest(requestId, values);

    if (!result.success) {
      toast.error(result.message);
      return;
    }

    toast.success("Leave request rejected.");
    onRejected();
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
          Reject leave request
        </h2>

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-4 flex flex-col gap-4">
          <FormField label="Comment (optional)" htmlFor="reject-comment" error={errors.comment?.message}>
            <textarea
              id="reject-comment"
              rows={3}
              aria-describedby={errors.comment ? "reject-comment-error" : undefined}
              className="w-full rounded-none border border-hairline-strong bg-canvas px-3 py-2 text-body-md text-ink"
              {...register("comment")}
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
              className="rounded-sm bg-danger-text px-4 py-2 text-button-md text-on-dark disabled:opacity-60"
            >
              {isSubmitting ? "Rejecting…" : "Reject"}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
