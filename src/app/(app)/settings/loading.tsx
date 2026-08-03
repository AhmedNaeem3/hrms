import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";

export default function SettingsLoading() {
  return (
    <div className="flex flex-col gap-6">
      <LoadingSkeleton variant="text" rows={2} className="max-w-md" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <LoadingSkeleton variant="card" />
        <LoadingSkeleton variant="card" />
        <LoadingSkeleton variant="card" />
        <LoadingSkeleton variant="card" />
      </div>
    </div>
  );
}
