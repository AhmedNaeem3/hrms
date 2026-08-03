"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { submitSignupRequest } from "@/actions/signup-requests";
import { FormField } from "@/components/shared/FormField";
import { signupRequestSchema, type SignupRequestInput } from "@/utils/validations";

export function SignupRequestForm() {
  const [submitted, setSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SignupRequestInput>({
    resolver: zodResolver(signupRequestSchema),
    defaultValues: { organizationName: "", requesterFirstName: "", requesterLastName: "", requesterEmail: "" },
  });

  async function onSubmit(values: SignupRequestInput) {
    const result = await submitSignupRequest(values);

    if (!result.success) {
      if (result.fieldErrors) {
        for (const [field, messages] of Object.entries(result.fieldErrors)) {
          setError(field as keyof SignupRequestInput, { message: messages[0] });
        }
      }
      toast.error(result.message);
      return;
    }

    setSubmitted(true);
  }

  if (submitted) {
    return (
      <div className="rounded-lg border border-hairline bg-canvas p-8 shadow-sm">
        <h1 className="text-heading-4 text-ink">Request received</h1>
        <p className="mt-2 text-body-sm text-steel">
          Thanks for your interest. We&apos;ll review your request and email you a setup link once it&apos;s
          approved.
        </p>
        <Link href="/login" className="mt-6 inline-block text-body-sm text-brand-green-dark">
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-hairline bg-canvas p-8 shadow-sm">
      <h1 className="text-heading-4 text-ink">Request a workspace</h1>
      <p className="mt-1 text-body-sm text-steel">
        Tell us about your company. We&apos;ll email you a setup link once your request is approved.
      </p>

      <form className="mt-6 flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <FormField label="Company name" htmlFor="organizationName" error={errors.organizationName?.message} required>
          <input
            id="organizationName"
            required
            aria-describedby={errors.organizationName ? "organizationName-error" : undefined}
            className="h-11 rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink"
            {...register("organizationName")}
          />
        </FormField>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="First name" htmlFor="requesterFirstName" error={errors.requesterFirstName?.message} required>
            <input
              id="requesterFirstName"
              required
              aria-describedby={errors.requesterFirstName ? "requesterFirstName-error" : undefined}
              className="h-11 rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink"
              {...register("requesterFirstName")}
            />
          </FormField>

          <FormField label="Last name" htmlFor="requesterLastName" error={errors.requesterLastName?.message} required>
            <input
              id="requesterLastName"
              required
              aria-describedby={errors.requesterLastName ? "requesterLastName-error" : undefined}
              className="h-11 rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink"
              {...register("requesterLastName")}
            />
          </FormField>
        </div>

        <FormField label="Work email" htmlFor="requesterEmail" error={errors.requesterEmail?.message} required>
          <input
            id="requesterEmail"
            type="email"
            autoComplete="email"
            required
            aria-describedby={errors.requesterEmail ? "requesterEmail-error" : undefined}
            className="h-11 rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink"
            {...register("requesterEmail")}
          />
        </FormField>

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-2 h-11 rounded-sm bg-brand-green text-button-md text-on-primary disabled:opacity-60"
        >
          {isSubmitting ? "Submitting…" : "Request access"}
        </button>

        <p className="text-center text-body-sm text-steel">
          Already have a workspace?{" "}
          <Link href="/login" className="text-brand-green-dark">
            Sign in
          </Link>
        </p>
      </form>
    </div>
  );
}
