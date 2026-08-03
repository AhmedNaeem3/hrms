import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";

export default function OnboardingTemplatesSettingsLoading() {
  return (
    <div className="flex flex-col gap-6">
      <LoadingSkeleton variant="text" rows={2} className="max-w-md" />
      <LoadingSkeleton variant="list" rows={5} />
    </div>
  );
}
