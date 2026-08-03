"use client";

import { Doughnut } from "react-chartjs-2";

import { CHART_COLORS } from "@/lib/charts/register";

interface TeamAttendanceDoughnutProps {
  clockedInToday: number;
  teamSize: number;
}

export function TeamAttendanceDoughnut({ clockedInToday, teamSize }: TeamAttendanceDoughnutProps) {
  const notClockedIn = Math.max(0, teamSize - clockedInToday);
  const percent = teamSize > 0 ? Math.round((clockedInToday / teamSize) * 100) : 0;

  const data = {
    labels: ["Clocked in", "Not clocked in"],
    datasets: [
      {
        data: teamSize > 0 ? [clockedInToday, notClockedIn] : [0, 1],
        backgroundColor: [CHART_COLORS.brandGreenMid, CHART_COLORS.hairlineSoft],
        hoverBackgroundColor: [CHART_COLORS.brandGreenDark, CHART_COLORS.hairline],
        borderWidth: 0,
      },
    ],
  };

  return (
    <div className="flex items-center gap-4">
      <div className="relative h-20 w-20 shrink-0">
        <Doughnut
          data={data}
          options={{
            responsive: true,
            maintainAspectRatio: false,
            cutout: "72%",
            plugins: {
              legend: { display: false },
              tooltip: {
                enabled: teamSize > 0,
                backgroundColor: CHART_COLORS.ink,
                padding: 8,
                cornerRadius: 6,
                callbacks: { label: (context) => ` ${context.label}: ${context.parsed}` },
              },
            },
          }}
        />
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="text-body-sm font-semibold text-ink">{percent}%</span>
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <p className="text-body-sm font-medium text-steel">Team attendance today</p>
        <p className="text-heading-4 text-ink">
          {clockedInToday}/{teamSize}
        </p>
        <p className="text-caption text-steel">Clocked in</p>
      </div>
    </div>
  );
}
