"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { resetPassword } from "@/actions/auth";
import { FormField } from "@/components/shared/FormField";
import { resetPasswordSchema, type ResetPasswordInput } from "@/utils/validations";

export function ResetPasswordForm() {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  async function onSubmit(values: ResetPasswordInput) {
    const result = await resetPassword(values);

    if (!result.success) {
      if (result.fieldErrors) {
        for (const [field, messages] of Object.entries(result.fieldErrors)) {
          setError(field as keyof ResetPasswordInput, { message: messages[0] });
        }
      }
      toast.error(result.message);
    }
  }

  return (
    <div className="rounded-lg border border-hairline bg-canvas p-8 shadow-sm">
      <h1 className="text-heading-4 text-ink">Set a new password</h1>
      <p className="mt-1 text-body-sm text-steel">Choose a new password for your account.</p>

      <form className="mt-6 flex flex-col gap-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <FormField label="New password" htmlFor="password" error={errors.password?.message} required>
          <input
            id="password"
            type="password"
            autoComplete="new-password"
            required
            aria-describedby={errors.password ? "password-error" : undefined}
            className="h-11 rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink"
            {...register("password")}
          />
        </FormField>

        <FormField
          label="Confirm password"
          htmlFor="confirmPassword"
          error={errors.confirmPassword?.message}
          required
        >
          <input
            id="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
            aria-describedby={errors.confirmPassword ? "confirmPassword-error" : undefined}
            className="h-11 rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink"
            {...register("confirmPassword")}
          />
        </FormField>

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-2 h-11 rounded-sm bg-brand-green text-button-md text-on-primary disabled:opacity-60"
        >
          {isSubmitting ? "Saving…" : "Save new password"}
        </button>
      </form>
    </div>
  );
}
