import { FileQuestion } from "lucide-react";
import Link from "next/link";

import { EmptyState } from "@/components/shared/EmptyState";

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-4">
      <EmptyState
        icon={FileQuestion}
        title="Page not found"
        description="The page you're looking for doesn't exist or has moved."
        action={
          <Link
            href="/dashboard"
            className="rounded-sm bg-brand-green px-4 py-2 text-button-md text-on-primary"
          >
            Back to dashboard
          </Link>
        }
      />
    </div>
  );
}
