import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";

export default function TimeOffLoading() {
  return (
    <div className="flex flex-col gap-8">
      <LoadingSkeleton variant="text" rows={2} className="max-w-md" />

      <div className="flex flex-col gap-4">
        <LoadingSkeleton variant="text" rows={1} className="max-w-xs" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <LoadingSkeleton variant="card" />
          <LoadingSkeleton variant="card" />
          <LoadingSkeleton variant="card" />
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <LoadingSkeleton variant="text" rows={1} className="max-w-xs" />
        <LoadingSkeleton variant="table" rows={5} />
      </div>

      <div className="flex flex-col gap-4">
        <LoadingSkeleton variant="text" rows={1} className="max-w-xs" />
        <LoadingSkeleton variant="list" rows={4} />
      </div>
    </div>
  );
}
