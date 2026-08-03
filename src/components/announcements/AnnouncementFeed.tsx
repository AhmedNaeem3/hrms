"use client";

import { Megaphone } from "lucide-react";

import { AnnouncementCard } from "@/components/announcements/AnnouncementCard";
import { AnnouncementFilterPills } from "@/components/announcements/AnnouncementFilterPills";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { Pagination } from "@/components/shared/Pagination";
import { useAnnouncements } from "@/hooks/useAnnouncements";
import type { UseAnnouncementsInitialData } from "@/types/announcement";

interface AnnouncementFeedProps {
  organizationTimezone: string;
  canManage: boolean;
  initialData?: UseAnnouncementsInitialData;
}

export function AnnouncementFeed({ organizationTimezone, canManage, initialData }: AnnouncementFeedProps) {
  const state = useAnnouncements(initialData);
  const hasActiveFilters = state.status !== null || state.scope !== null;

  function clearFilters() {
    state.setStatus(null);
    state.setScope(null);
  }

  return (
    <div className="flex flex-col gap-6">
      <AnnouncementFilterPills
        status={state.status}
        onStatusChange={state.setStatus}
        scope={state.scope}
        onScopeChange={state.setScope}
        showStatusFilter={canManage}
      />

      {state.error ? (
        <ErrorState description={state.error} action={<RetryButton onClick={state.retry} />} />
      ) : state.loading ? (
        <div className="flex flex-col gap-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <LoadingSkeleton key={index} variant="card" />
          ))}
        </div>
      ) : state.announcements.length === 0 ? (
        <EmptyState
          icon={Megaphone}
          title={hasActiveFilters ? "No announcements match these filters" : "No announcements yet"}
          description={
            hasActiveFilters
              ? "Try a different status or scope."
              : canManage
                ? "Create your first announcement to share updates with your organization."
                : "Check back later for company updates."
          }
          action={hasActiveFilters ? <RetryButton onClick={clearFilters} label="Clear filters" /> : undefined}
        />
      ) : (
        <div className="flex flex-col gap-4">
          {state.announcements.map((announcement, index) => (
            <AnnouncementCard
              key={announcement.id}
              announcement={announcement}
              organizationTimezone={organizationTimezone}
              showStatus={canManage}
              animationDelayMs={Math.min(index, 6) * 40}
            />
          ))}
        </div>
      )}

      {!state.error && !state.loading && state.announcements.length > 0 ? (
        <Pagination
          page={state.pagination.currentPage}
          pageSize={state.pagination.limit}
          totalCount={state.pagination.totalCount}
          onPageChange={state.setPage}
          itemLabel="Announcements"
        />
      ) : null}
    </div>
  );
}

function RetryButton({ onClick, label = "Try again" }: { onClick: () => void; label?: string }) {
  return (
    <button type="button" onClick={onClick} className="rounded-sm border border-hairline-strong px-4 py-2 text-button-md text-ink">
      {label}
    </button>
  );
}
