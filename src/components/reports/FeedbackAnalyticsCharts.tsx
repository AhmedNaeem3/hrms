"use client";

import { useEffect, useState } from "react";

import { getFeedbackAnalyticsAction } from "@/actions/feedback";
import { HeadcountBreakdownChart } from "@/components/dashboard/HeadcountBreakdownChart";
import { EmployeeAvatar } from "@/components/shared/EmployeeAvatar";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import { FEEDBACK_TYPE_LABELS } from "@/constants";
import type { FeedbackAnalyticsData } from "@/types/feedback";

interface FeedbackAnalyticsChartsProps {
  data?: FeedbackAnalyticsData;
}

const EMPTY_DATA: FeedbackAnalyticsData = { volumeByType: [], tagDistribution: [], topRecognized: [] };

function splitName(fullName: string): [string, string] {
  const [first, ...rest] = fullName.split(" ");
  return [first ?? "", rest.join(" ")];
}

export function FeedbackAnalyticsCharts({ data: initialData }: FeedbackAnalyticsChartsProps) {
  const [data, setData] = useState<FeedbackAnalyticsData | null>(initialData ?? null);

  useEffect(() => {
    if (initialData !== undefined) return;

    getFeedbackAnalyticsAction().then((result) => {
      setData(result.success && result.data ? result.data : EMPTY_DATA);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!data) {
    return (
      <div className="flex flex-col gap-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <LoadingSkeleton variant="card" />
          <LoadingSkeleton variant="card" />
        </div>
        <LoadingSkeleton variant="list" rows={5} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="flex flex-col gap-4 rounded-lg border border-hairline bg-canvas p-6">
          <HeadcountBreakdownChart
            title="Feedback volume by type"
            view="graph"
            items={data.volumeByType.map((item) => ({
              id: item.feedbackType,
              label: FEEDBACK_TYPE_LABELS[item.feedbackType],
              count: item.entryCount,
            }))}
          />
        </section>

        <section className="flex flex-col gap-4 rounded-lg border border-hairline bg-canvas p-6">
          <HeadcountBreakdownChart
            title="Tag distribution"
            view="graph"
            items={data.tagDistribution.map((item) => ({ id: item.tagId, label: item.tagName, count: item.usageCount }))}
          />
        </section>
      </div>

      <section className="flex flex-col gap-4 rounded-lg border border-hairline bg-canvas p-6">
        <h2 className="text-heading-5 text-ink">Most recognized</h2>
        {data.topRecognized.length === 0 ? (
          <p className="text-body-sm text-steel">No recognition given yet.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-hairline-soft rounded-none border border-hairline">
            {data.topRecognized.map((item, index) => {
              const [firstName, lastName] = splitName(item.employeeName);
              return (
                <li key={item.employeeId} className="flex items-center gap-3 px-4 py-3">
                  <span className="w-5 text-body-sm font-semibold text-steel">{index + 1}</span>
                  <EmployeeAvatar avatarUrl={item.employeeAvatarUrl} firstName={firstName} lastName={lastName} size="sm" />
                  <span className="flex-1 text-body-sm font-medium text-ink">{item.employeeName}</span>
                  <span className="text-body-sm text-steel">
                    {item.recognitionCount} {item.recognitionCount === 1 ? "recognition" : "recognitions"}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
