"use client";

import { Doughnut } from "react-chartjs-2";

import { CHART_COLORS } from "@/lib/charts/register";
import type { LeaveBalanceListItem } from "@/types/leave";

interface LeaveBalanceOverviewChartProps {
  balances: LeaveBalanceListItem[];
}

export function LeaveBalanceOverviewChart({ balances }: LeaveBalanceOverviewChartProps) {
  const usedDays = balances.reduce((sum, balance) => sum + balance.usedDays, 0);
  const pendingDays = balances.reduce((sum, balance) => sum + balance.pendingDays, 0);
  const availableDays = balances.reduce((sum, balance) => sum + balance.availableDays, 0);
  const total = usedDays + pendingDays + availableDays;
  const isEmpty = total === 0;

  const data = {
    labels: ["Available", "Pending", "Used"],
    datasets: [
      {
        data: isEmpty ? [1] : [availableDays, pendingDays, usedDays],
        backgroundColor: isEmpty
          ? [CHART_COLORS.hairlineSoft]
          : [CHART_COLORS.brandGreenMid, CHART_COLORS.warningText, CHART_COLORS.steel],
        hoverBackgroundColor: isEmpty
          ? [CHART_COLORS.hairlineSoft]
          : [CHART_COLORS.brandGreenDark, CHART_COLORS.warningText, CHART_COLORS.ink],
        borderWidth: 0,
      },
    ],
  };

  return (
    <div className="flex items-center gap-6">
      <div className="relative h-28 w-28 shrink-0">
        <Doughnut
          data={data}
          options={{
            responsive: true,
            maintainAspectRatio: false,
            cutout: "68%",
            plugins: {
              legend: { display: false },
              tooltip: {
                enabled: !isEmpty,
                backgroundColor: CHART_COLORS.ink,
                padding: 8,
                cornerRadius: 6,
                callbacks: { label: (context) => ` ${context.label}: ${context.parsed} days` },
              },
            },
          }}
        />
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-heading-5 text-ink">{total}</span>
          <span className="text-caption text-steel">days</span>
        </div>
      </div>

      <ul className="flex flex-col gap-1.5">
        <li className="flex items-center gap-2 text-body-sm text-ink">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: CHART_COLORS.brandGreenMid }} />
          Available: {availableDays}
        </li>
        <li className="flex items-center gap-2 text-body-sm text-ink">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: CHART_COLORS.warningText }} />
          Pending: {pendingDays}
        </li>
        <li className="flex items-center gap-2 text-body-sm text-ink">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: CHART_COLORS.steel }} />
          Used: {usedDays}
        </li>
      </ul>
    </div>
  );
}
