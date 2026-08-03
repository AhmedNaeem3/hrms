import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";

export default function FeedbackReceivedLoading() {
  return (
    <div className="flex flex-col gap-6">
      <LoadingSkeleton variant="text" rows={2} className="max-w-md" />
      <div className="flex flex-col gap-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <LoadingSkeleton key={index} variant="card" />
        ))}
      </div>
    </div>
  );
}
