"use client";

import { useEffect } from "react";

import { ErrorState } from "@/components/shared/ErrorState";

export default function OwnerDashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex flex-col gap-6">
      <ErrorState
        title="Could not load the owner dashboard"
        description="An unexpected error occurred. Please try again."
        action={
          <button
            type="button"
            onClick={reset}
            className="rounded-sm bg-brand-green px-4 py-2 text-button-md text-on-primary"
          >
            Try again
          </button>
        }
      />
    </div>
  );
}
