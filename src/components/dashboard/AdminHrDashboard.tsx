"use client";

import { BarChart3, CalendarClock, CheckSquare, Table2, UserPlus, Users, UsersRound } from "lucide-react";
import { useState } from "react";

import { RecentAnnouncementsWidget } from "@/components/announcements/RecentAnnouncementsWidget";
import { StatCard } from "@/components/shared/StatCard";
import type { AdminHrDashboardProps, HeadcountChartView } from "@/types/dashboard";

import { HeadcountBreakdownChart } from "./HeadcountBreakdownChart";
import { UpcomingBirthdaysWidget } from "./UpcomingBirthdaysWidget";

export function AdminHrDashboard({ data }: AdminHrDashboardProps) {
  const [chartView, setChartView] = useState<HeadcountChartView>("graph");

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Active employees" value={data.activeEmployeeCount} icon={Users} href="/people" />
        <StatCard label="New hires this month" value={data.newHiresThisMonth} icon={UserPlus} href="/people" />
        <StatCard label="Employees out today" value={data.employeesOutCount} icon={UsersRound} href="/time-off" />
        <StatCard
          label="Pending leave requests"
          value={data.pendingLeaveRequestsCount}
          icon={CalendarClock}
          href="/time-off"
        />
        <StatCard
          label="Incomplete onboarding tasks"
          value={data.incompleteOnboardingCount}
          icon={CheckSquare}
          href="/onboarding"
        />
      </div>

      <div className="flex flex-col gap-4">
        <div className="flex justify-end">
          <div role="group" aria-label="Headcount chart display" className="flex rounded-sm border border-hairline-strong p-0.5">
            <button
              type="button"
              onClick={() => setChartView("graph")}
              aria-pressed={chartView === "graph"}
              className={`flex items-center gap-1.5 rounded-sm px-2.5 py-1 text-caption font-medium ${
                chartView === "graph" ? "bg-surface-feature text-brand-green-dark" : "text-steel hover:text-ink"
              }`}
            >
              <BarChart3 aria-hidden="true" className="h-3.5 w-3.5" />
              Graph
            </button>
            <button
              type="button"
              onClick={() => setChartView("table")}
              aria-pressed={chartView === "table"}
              className={`flex items-center gap-1.5 rounded-sm px-2.5 py-1 text-caption font-medium ${
                chartView === "table" ? "bg-surface-feature text-brand-green-dark" : "text-steel hover:text-ink"
              }`}
            >
              <Table2 aria-hidden="true" className="h-3.5 w-3.5" />
              Table
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="flex flex-col gap-4 rounded-lg border border-hairline bg-canvas p-6">
            <HeadcountBreakdownChart
              title="Headcount by department"
              view={chartView}
              items={data.headcountByDepartment.map((item) => ({
                id: item.departmentId,
                label: item.departmentName,
                count: item.employeeCount,
              }))}
            />
          </section>

          <section className="flex flex-col gap-4 rounded-lg border border-hairline bg-canvas p-6">
            <HeadcountBreakdownChart
              title="Headcount by location"
              view={chartView}
              items={data.headcountByLocation.map((item) => ({
                id: item.locationId,
                label: item.locationName,
                count: item.employeeCount,
              }))}
            />
          </section>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <RecentAnnouncementsWidget announcements={data.recentAnnouncements} organizationTimezone={data.organizationTimezone} />
        <UpcomingBirthdaysWidget entries={data.upcomingBirthdays} />
      </div>
    </div>
  );
}
