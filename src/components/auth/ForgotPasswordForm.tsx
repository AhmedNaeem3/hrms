"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { requestPasswordReset } from "@/actions/auth";
import { FormField } from "@/components/shared/FormField";
import { forgotPasswordSchema, type ForgotPasswordInput } from "@/utils/validations";

export function ForgotPasswordForm() {
  const [submitted, setSubmitted] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  async function onSubmit(values: ForgotPasswordInput) {
    const result = await requestPasswordReset(values);

    if (!result.success) {
      toast.error(result.message);
      return;
    }

    setSubmitted(true);
  }

  if (submitted) {
    return (
      <div className="rounded-lg border border-hairline bg-canvas p-8 text-center shadow-sm">
        <h1 className="text-heading-4 text-ink">Check your email</h1>
        <p className="mt-2 text-body-sm text-steel">
          If an account exists for that email, we&apos;ve sent a link to reset your password.
        </p>
        <Link href="/login" className="mt-6 inline-block text-body-sm text-brand-green-dark">
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-hairline bg-canvas p-8 shadow-sm">
      <h1 className="text-heading-4 text-ink">Forgot password</h1>
      <p className="mt-1 text-body-sm text-steel">
        Enter your email and we&apos;ll send you a link to reset your password.
      </p>

      <form className="mt-6 flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <FormField label="Email" htmlFor="email" error={errors.email?.message} required>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            aria-describedby={errors.email ? "email-error" : undefined}
            className="h-11 rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink"
            {...register("email")}
          />
        </FormField>

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-2 h-11 rounded-sm bg-brand-green text-button-md text-on-primary disabled:opacity-60"
        >
          {isSubmitting ? "Sending…" : "Send reset link"}
        </button>

        <Link href="/login" className="text-center text-body-sm text-brand-green-dark">
          Back to sign in
        </Link>
      </form>
    </div>
  );
}
