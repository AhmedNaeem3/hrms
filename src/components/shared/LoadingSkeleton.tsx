import type { LoadingSkeletonProps } from "@/types/ui";

export function LoadingSkeleton({ variant = "text", rows = 3, className }: LoadingSkeletonProps) {
  if (variant === "card") {
    return (
      <div
        role="status"
        aria-label="Loading"
        className={`animate-pulse rounded-lg border border-hairline bg-canvas p-6${className ? ` ${className}` : ""}`}
      >
        <div className="h-4 w-1/3 rounded-xs bg-hairline-soft" />
        <div className="mt-4 space-y-2">
          <div className="h-3 w-full rounded-xs bg-hairline-soft" />
          <div className="h-3 w-5/6 rounded-xs bg-hairline-soft" />
        </div>
      </div>
    );
  }

  if (variant === "table") {
    return (
      <div
        role="status"
        aria-label="Loading"
        className={`animate-pulse overflow-hidden rounded-lg border border-hairline${className ? ` ${className}` : ""}`}
      >
        <div className="h-10 bg-surface" />
        <div className="divide-y divide-hairline-soft">
          {Array.from({ length: rows }).map((_, index) => (
            <div key={index} className="h-12 bg-canvas" />
          ))}
        </div>
      </div>
    );
  }

  if (variant === "comment") {
    return (
      <div
        role="status"
        aria-label="Loading comments"
        className={`animate-pulse space-y-4${className ? ` ${className}` : ""}`}
      >
        {Array.from({ length: rows }).map((_, index) => (
          <div key={index} className="flex gap-3">
            <div className="h-8 w-8 shrink-0 rounded-full bg-hairline-soft" />
            <div className="flex flex-1 flex-col gap-2">
              <div className="h-3 w-32 rounded-xs bg-hairline-soft" />
              <div className="h-3 w-full rounded-xs bg-hairline-soft" />
              <div className="h-3 rounded-xs bg-hairline-soft" style={{ width: index % 2 === 0 ? "70%" : "45%" }} />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (variant === "list") {
    return (
      <div
        role="status"
        aria-label="Loading"
        className={`animate-pulse space-y-3${className ? ` ${className}` : ""}`}
      >
        {Array.from({ length: rows }).map((_, index) => (
          <div key={index} className="h-12 rounded-md border border-hairline bg-canvas" />
        ))}
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-label="Loading"
      className={`animate-pulse space-y-2${className ? ` ${className}` : ""}`}
    >
      {Array.from({ length: rows }).map((_, index) => (
        <div
          key={index}
          className="h-3 rounded-xs bg-hairline-soft"
          style={{ width: index === rows - 1 ? "60%" : "100%" }}
        />
      ))}
    </div>
  );
}
