"use client";

import { useEffect } from "react";

import "./globals.css";

export default function GlobalError({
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
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-canvas px-4 text-center">
        <div className="flex flex-col items-center gap-4">
          <h1 className="text-heading-4 text-ink">Something went wrong</h1>
          <p className="max-w-sm text-body-sm text-steel">
            An unexpected error occurred. Please try again.
          </p>
          <button
            type="button"
            onClick={reset}
            className="rounded-sm bg-brand-green px-4 py-2 text-button-md text-on-primary"
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
