"use client";

import { ArrowRight, CheckCircle2, Circle, PartyPopper } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { dismissGettingStartedAction } from "@/actions/organization";
import type { GettingStartedStatus } from "@/types/getting-started";

export function GettingStartedChecklist({ status }: { status: GettingStartedStatus }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleDismiss() {
    startTransition(async () => {
      await dismissGettingStartedAction();
      router.push("/dashboard");
    });
  }

  const progressPercent = status.totalCount === 0 ? 0 : Math.round((status.completedCount / status.totalCount) * 100);

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-lg border border-hairline bg-canvas p-6 sm:p-8">
        {status.isComplete ? (
          <div className="flex items-center gap-3">
            <PartyPopper aria-hidden="true" className="h-6 w-6 text-brand-green-dark" />
            <p className="text-body-md text-ink">
              You&apos;ve completed setup. Your workspace is ready to go — dismiss this checklist whenever you like.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-body-sm text-steel">
              <span>
                {status.completedCount} of {status.totalCount} steps complete
              </span>
              <span>{progressPercent}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-surface-soft" role="progressbar" aria-valuenow={progressPercent} aria-valuemin={0} aria-valuemax={100}>
              <div className="h-full rounded-full bg-brand-green transition-[width]" style={{ width: `${progressPercent}%` }} />
            </div>
          </div>
        )}
      </div>

      <ol className="flex flex-col gap-3">
        {status.steps.map((step) => (
          <li key={step.key}>
            <Link
              href={step.href}
              className="flex items-center gap-4 rounded-lg border border-hairline bg-canvas p-4 hover:border-hairline-strong hover:bg-surface sm:p-5"
            >
              {step.complete ? (
                <CheckCircle2 aria-hidden="true" className="h-6 w-6 shrink-0 text-success-text" />
              ) : (
                <Circle aria-hidden="true" className="h-6 w-6 shrink-0 text-hairline-strong" />
              )}
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className={`text-body-md font-semibold ${step.complete ? "text-steel line-through" : "text-ink"}`}>
                  {step.label}
                </span>
                <span className="text-body-sm text-steel">{step.description}</span>
              </span>
              <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 text-steel" />
            </Link>
          </li>
        ))}
      </ol>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleDismiss}
          disabled={isPending}
          className="text-button-md text-steel hover:text-ink disabled:opacity-60"
        >
          {isPending ? "Dismissing…" : "Dismiss this checklist"}
        </button>
      </div>
    </div>
  );
}
