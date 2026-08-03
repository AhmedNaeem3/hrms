"use client";

import { Bar } from "react-chartjs-2";

import { CHART_COLORS } from "@/lib/charts/register";
import type { HeadcountBreakdownChartProps } from "@/types/dashboard";

const CHART_HEIGHT = 260;

export function HeadcountBreakdownChart({ title, items, view }: HeadcountBreakdownChartProps) {
  const isEmpty = items.length === 0;

  const data = {
    labels: isEmpty ? ["No data yet"] : items.map((item) => item.label),
    datasets: [
      {
        label: "Employees",
        data: isEmpty ? [0] : items.map((item) => item.count),
        backgroundColor: isEmpty ? CHART_COLORS.hairline : CHART_COLORS.brandGreenMid,
        hoverBackgroundColor: isEmpty ? CHART_COLORS.hairline : CHART_COLORS.brandGreenDark,
        borderRadius: 4,
        maxBarThickness: 24,
      },
    ],
  };

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-heading-5 text-ink">{title}</h2>

      {view === "graph" || isEmpty ? (
        <div style={{ height: CHART_HEIGHT }}>
          <Bar
            data={data}
            options={{
              indexAxis: "y" as const,
              responsive: true,
              maintainAspectRatio: false,
              plugins: {
                legend: { display: false },
                tooltip: {
                  enabled: !isEmpty,
                  backgroundColor: CHART_COLORS.ink,
                  padding: 10,
                  cornerRadius: 6,
                  titleFont: { family: "inherit" },
                  bodyFont: { family: "inherit" },
                  callbacks: {
                    label: (context) => ` ${context.parsed.x} ${context.parsed.x === 1 ? "employee" : "employees"}`,
                  },
                },
              },
              scales: {
                x: {
                  beginAtZero: true,
                  max: isEmpty ? 1 : undefined,
                  ticks: { precision: 0, color: CHART_COLORS.steel, font: { family: "inherit" } },
                  grid: { color: CHART_COLORS.hairlineSoft },
                  border: { display: false },
                },
                y: {
                  ticks: { color: isEmpty ? CHART_COLORS.steel : CHART_COLORS.ink, font: { family: "inherit" } },
                  grid: { display: false },
                  border: { display: false },
                },
              },
            }}
          />
        </div>
      ) : (
        <div className="overflow-x-auto rounded-none border border-hairline">
          <table className="w-full text-left text-body-sm">
            <thead className="bg-hairline-soft text-caption font-semibold uppercase text-slate">
              <tr>
                <th scope="col" className="px-4 py-2">
                  Name
                </th>
                <th scope="col" className="px-4 py-2">
                  Employees
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline-soft">
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-2 text-ink">{item.label}</td>
                  <td className="px-4 py-2 text-steel">{item.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
