import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";

export default function OwnerDashboardLoading() {
  return (
    <div className="flex flex-col gap-6">
      <LoadingSkeleton variant="text" rows={2} className="max-w-md" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <LoadingSkeleton variant="card" />
        <LoadingSkeleton variant="card" />
        <LoadingSkeleton variant="card" />
      </div>
      <LoadingSkeleton variant="table" rows={5} />
      <LoadingSkeleton variant="table" rows={5} />
    </div>
  );
}
