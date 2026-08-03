"use client";

import { HeartHandshake } from "lucide-react";

import { FeedbackCard } from "@/components/feedback/FeedbackCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { Pagination } from "@/components/shared/Pagination";
import { FEEDBACK_TYPE_LABELS } from "@/constants";
import type { FeedbackType } from "@/enums";
import { useFeedbackFeed, type FeedbackFeedKind } from "@/hooks/useFeedbackFeed";
import type { UseFeedbackFeedInitialData } from "@/types/feedback";

interface FeedbackFeedProps {
  kind: FeedbackFeedKind;
  employeeId?: string;
  organizationTimezone: string;
  showTypeFilter?: boolean;
  emptyTitle: string;
  emptyDescription: string;
  initialData?: UseFeedbackFeedInitialData;
}

const TYPE_OPTIONS: (FeedbackType | null)[] = [null, "RECOGNITION", "CONSTRUCTIVE", "GENERAL"];

export function FeedbackFeed({
  kind,
  employeeId,
  organizationTimezone,
  showTypeFilter,
  emptyTitle,
  emptyDescription,
  initialData,
}: FeedbackFeedProps) {
  const state = useFeedbackFeed(kind, employeeId, initialData);

  return (
    <div className="flex flex-col gap-6">
      {showTypeFilter ? (
        <div role="group" aria-label="Feedback type" className="flex flex-wrap gap-1.5">
          {TYPE_OPTIONS.map((option) => {
            const isActive = option === state.type;
            return (
              <button
                key={option ?? "all"}
                type="button"
                onClick={() => state.setType(option)}
                aria-pressed={isActive}
                className={`rounded-full border px-3 py-1.5 text-caption font-semibold transition-colors ${
                  isActive ? "border-ink bg-ink text-on-dark" : "border-hairline text-steel hover:bg-surface"
                }`}
              >
                {option ? FEEDBACK_TYPE_LABELS[option] : "All"}
              </button>
            );
          })}
        </div>
      ) : null}

      {state.error ? (
        <ErrorState
          description={state.error}
          action={
            <button
              type="button"
              onClick={state.retry}
              className="rounded-sm border border-hairline-strong px-4 py-2 text-button-md text-ink"
            >
              Try again
            </button>
          }
        />
      ) : state.loading ? (
        <div className="flex flex-col gap-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <LoadingSkeleton key={index} variant="card" />
          ))}
        </div>
      ) : state.entries.length === 0 ? (
        <EmptyState icon={HeartHandshake} title={emptyTitle} description={emptyDescription} />
      ) : (
        <div className="flex flex-col gap-4">
          {state.entries.map((entry, index) => (
            <FeedbackCard
              key={entry.id}
              entry={entry}
              organizationTimezone={organizationTimezone}
              animationDelayMs={Math.min(index, 6) * 40}
            />
          ))}
        </div>
      )}

      {!state.error && !state.loading && state.entries.length > 0 ? (
        <Pagination
          page={state.pagination.currentPage}
          pageSize={state.pagination.limit}
          totalCount={state.pagination.totalCount}
          onPageChange={state.setPage}
          itemLabel="Feedback"
        />
      ) : null}
    </div>
  );
}
