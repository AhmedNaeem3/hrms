import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";

export default function ProjectSettingsLoading() {
  return (
    <div className="flex flex-col gap-6">
      <LoadingSkeleton variant="text" rows={2} className="max-w-md" />
      <LoadingSkeleton variant="card" className="min-h-48" />
      <LoadingSkeleton variant="card" className="min-h-64" />
      <LoadingSkeleton variant="card" className="min-h-48" />
    </div>
  );
}
