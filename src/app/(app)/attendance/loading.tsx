import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";

export default function AttendanceLoading() {
  return (
    <div className="flex flex-col gap-8">
      <LoadingSkeleton variant="text" rows={2} className="max-w-md" />

      <div className="flex flex-col gap-4">
        <LoadingSkeleton variant="text" rows={1} className="max-w-xs" />
        <LoadingSkeleton variant="card" />
        <LoadingSkeleton variant="table" rows={5} />
      </div>

      <div className="flex flex-col gap-4">
        <LoadingSkeleton variant="text" rows={1} className="max-w-xs" />
        <LoadingSkeleton variant="table" rows={8} />
      </div>
    </div>
  );
}
