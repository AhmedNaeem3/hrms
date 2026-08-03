import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";

export default function LeaveBalancesSettingsLoading() {
  return (
    <div className="flex flex-col gap-6">
      <LoadingSkeleton variant="text" rows={2} className="max-w-md" />
      <LoadingSkeleton variant="table" rows={6} />
    </div>
  );
}
