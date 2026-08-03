import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";

export default function AnnouncementDetailLoading() {
  return (
    <div className="flex flex-col gap-6">
      <LoadingSkeleton variant="text" rows={1} className="max-w-40" />
      <LoadingSkeleton variant="card" className="min-h-80" />
    </div>
  );
}
