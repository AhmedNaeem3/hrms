"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { login } from "@/actions/auth";
import { FormField } from "@/components/shared/FormField";
import { loginSchema, type LoginInput } from "@/utils/validations";

export function LoginForm() {
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values: LoginInput) {
    const result = await login(values);

    if (!result.success) {
      if (result.fieldErrors) {
        for (const [field, messages] of Object.entries(result.fieldErrors)) {
          setError(field as keyof LoginInput, { message: messages[0] });
        }
      }
      toast.error(result.message);
    }
  }

  return (
    <div className="rounded-lg border border-hairline bg-canvas p-8 shadow-sm">
      <h1 className="text-heading-4 text-ink">Sign in</h1>
      <p className="mt-1 text-body-sm text-steel">Welcome back. Enter your details to continue.</p>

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

        <FormField label="Password" htmlFor="password" error={errors.password?.message} required>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            required
            aria-describedby={errors.password ? "password-error" : undefined}
            className="h-11 rounded-none border border-hairline-strong bg-canvas px-3 text-body-md text-ink"
            {...register("password")}
          />
        </FormField>

        <div className="flex justify-end">
          <Link href="/forgot-password" className="text-body-sm text-brand-green-dark">
            Forgot password?
          </Link>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-2 h-11 rounded-sm bg-brand-green text-button-md text-on-primary disabled:opacity-60"
        >
          {isSubmitting ? "Signing in…" : "Sign in"}
        </button>

        <p className="text-center text-body-sm text-steel">
          Don&apos;t have a workspace?{" "}
          <Link href="/signup" className="text-brand-green-dark">
            Sign up
          </Link>
        </p>
      </form>
    </div>
  );
}
