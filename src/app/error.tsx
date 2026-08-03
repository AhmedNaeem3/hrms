"use client";

import { useEffect } from "react";

import { ErrorState } from "@/components/shared/ErrorState";

export default function Error({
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
    <div className="flex min-h-screen items-center justify-center bg-surface px-4">
      <ErrorState
        title="Something went wrong"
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
