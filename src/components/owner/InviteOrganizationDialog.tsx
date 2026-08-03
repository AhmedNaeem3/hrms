"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Copy, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { createSetupInvitationFromDashboard } from "@/actions/owner";
import { FormField } from "@/components/shared/FormField";
import type { InviteOrganizationDialogProps } from "@/types/owner";
import {
  createSetupInvitationSchema,
  type CreateSetupInvitationFormValues,
  type CreateSetupInvitationInput,
} from "@/utils/validations";

const inputClassName = "h-11 w-full rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink";

const DEFAULT_VALUES: CreateSetupInvitationFormValues = {
  organizationNameHint: "",
  emailHint: "",
  expiryDays: 7,
};

export function InviteOrganizationDialog({ open, onClose, onCreated }: InviteOrganizationDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [link, setLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [emailOutcome, setEmailOutcome] = useState<{ address: string; sent: boolean } | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreateSetupInvitationFormValues, unknown, CreateSetupInvitationInput>({
    resolver: zodResolver(createSetupInvitationSchema),
    defaultValues: DEFAULT_VALUES,
  });

  useEffect(() => {
    const dialogEl = dialogRef.current;
    if (!dialogEl) return;

    if (open && !dialogEl.open) {
      reset(DEFAULT_VALUES);
      setLink(null);
      setCopied(false);
      setEmailOutcome(null);
      dialogEl.showModal();
    } else if (!open && dialogEl.open) {
      dialogEl.close();
    }
  }, [open, reset]);

  function handleClose() {
    if (link) {
      onCreated();
    }
    onClose();
  }

  async function onSubmit(values: CreateSetupInvitationInput) {
    const result = await createSetupInvitationFromDashboard(values);

    if (!result.success) {
      if (result.fieldErrors) {
        for (const [field, messages] of Object.entries(result.fieldErrors)) {
          setError(field as keyof CreateSetupInvitationInput, { message: messages[0] });
        }
      }
      toast.error(result.message);
      return;
    }

    if (!result.data) {
      toast.error("Could not create the setup invitation. Please try again.");
      return;
    }

    setLink(result.data.link);
    if (values.emailHint) {
      setEmailOutcome({ address: values.emailHint, sent: result.data.emailSent });
    }
  }

  async function handleCopy() {
    if (!link) return;
    await navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <dialog
      ref={dialogRef}
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) handleClose();
      }}
      aria-labelledby={titleId}
      className="fixed inset-0 m-auto max-h-[85vh] w-[min(28rem,calc(100vw-2rem))] overflow-y-auto rounded-none border border-hairline bg-canvas p-0 shadow-xl backdrop:bg-ink/40"
    >
      <div className="relative p-6">
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-sm text-steel hover:bg-surface hover:text-ink"
        >
          <X aria-hidden="true" className="h-4 w-4" />
        </button>
        <h2 id={titleId} className="pr-8 text-heading-5 text-ink">
          Invite a new organization
        </h2>

        {link ? (
          <div className="mt-4 flex flex-col gap-4">
            {emailOutcome ? (
              <p className="text-body-sm text-steel">
                {emailOutcome.sent ? (
                  <>
                    Invite email sent to <span className="font-medium text-ink">{emailOutcome.address}</span>. You
                    can also share the link directly:
                  </>
                ) : (
                  <>
                    Could not send the email to{" "}
                    <span className="font-medium text-ink">{emailOutcome.address}</span> automatically. Copy this
                    link and share it manually:
                  </>
                )}
              </p>
            ) : (
              <p className="text-body-sm text-steel">
                Share this link with the new organization&apos;s first admin. It can only be used once.
              </p>
            )}
            <div className="flex items-center gap-2 rounded-sm border border-hairline-strong bg-surface px-3 py-2">
              <span className="min-w-0 flex-1 truncate text-body-sm text-ink">{link}</span>
              <button
                type="button"
                onClick={handleCopy}
                aria-label="Copy link"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm text-brand-green-dark hover:bg-surface-soft"
              >
                {copied ? (
                  <Check aria-hidden="true" className="h-4 w-4" />
                ) : (
                  <Copy aria-hidden="true" className="h-4 w-4" />
                )}
              </button>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="mt-2 h-11 rounded-sm bg-brand-green text-button-md text-on-primary"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-4 flex flex-col gap-4">
            <FormField
              label="Organization name (optional)"
              htmlFor="organizationNameHint"
              error={errors.organizationNameHint?.message}
            >
              <input id="organizationNameHint" className={inputClassName} {...register("organizationNameHint")} />
            </FormField>
            <FormField
              label="Admin email (optional — we'll email them the link)"
              htmlFor="emailHint"
              error={errors.emailHint?.message}
            >
              <input id="emailHint" type="email" className={inputClassName} {...register("emailHint")} />
            </FormField>
            <FormField
              label="Expires in (days)"
              htmlFor="expiryDays"
              error={errors.expiryDays?.message}
              required
            >
              <input
                id="expiryDays"
                type="number"
                min={1}
                max={90}
                required
                className={inputClassName}
                {...register("expiryDays")}
              />
            </FormField>

            <div className="mt-2 flex justify-end gap-3">
              <button
                type="button"
                onClick={handleClose}
                className="rounded-sm border border-hairline-strong px-4 py-2 text-button-md text-ink"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="rounded-sm bg-brand-green px-4 py-2 text-button-md text-on-primary disabled:opacity-60"
              >
                {isSubmitting ? "Creating…" : "Create invite link"}
              </button>
            </div>
          </form>
        )}
      </div>
    </dialog>
  );
}
