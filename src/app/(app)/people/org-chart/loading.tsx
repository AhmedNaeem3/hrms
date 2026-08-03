import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";

export default function OrgChartLoading() {
  return (
    <div className="flex flex-col gap-6">
      <LoadingSkeleton variant="text" rows={2} className="max-w-md" />
      <LoadingSkeleton variant="card" className="min-h-96" />
    </div>
  );
}
