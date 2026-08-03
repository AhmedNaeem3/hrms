import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";

export default function ProjectBoardLoading() {
  return (
    <div className="flex flex-col gap-6">
      <LoadingSkeleton variant="text" rows={2} className="max-w-md" />

      <div className="grid grid-cols-3 gap-3">
        <LoadingSkeleton variant="card" />
        <LoadingSkeleton variant="card" />
        <LoadingSkeleton variant="card" />
      </div>

      <div className="flex gap-4">
        <LoadingSkeleton variant="card" className="h-[48vh] min-h-80 w-full" />
        <LoadingSkeleton variant="card" className="h-[48vh] min-h-80 w-full" />
        <LoadingSkeleton variant="card" className="h-[48vh] min-h-80 w-full" />
        <LoadingSkeleton variant="card" className="h-[48vh] min-h-80 w-full" />
      </div>
    </div>
  );
}
