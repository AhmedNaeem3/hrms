"use client";

import { CalendarClock, CheckSquare, Clock, Users } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { clockIn, clockOut } from "@/actions/attendance";
import { RecentAnnouncementsWidget } from "@/components/announcements/RecentAnnouncementsWidget";
import { MyLeaveBalances } from "@/components/leave/MyLeaveBalances";
import { LinkPendingIcon } from "@/components/shared/LinkButton";
import { StatCard } from "@/components/shared/StatCard";
import { ONBOARDING_TASK_STATUS_LABELS, ONBOARDING_TASK_STATUS_TONE } from "@/constants";
import type { EmployeeDashboardProps } from "@/types/dashboard";
import { formatTimeInTimezone } from "@/utils/format-datetime";

import { LeaveBalanceOverviewChart } from "./LeaveBalanceOverviewChart";
import { UpcomingBirthdaysWidget } from "./UpcomingBirthdaysWidget";

export function EmployeeDashboard({ data }: EmployeeDashboardProps) {
  const [openEntry, setOpenEntry] = useState(data.openAttendanceEntry);
  const [isClocking, setIsClocking] = useState(false);

  async function handleClockIn() {
    setIsClocking(true);
    const result = await clockIn();
    setIsClocking(false);

    if (!result.success) {
      toast.error(result.message);
      return;
    }

    setOpenEntry(result.data ?? null);
    toast.success("Clocked in.");
  }

  async function handleClockOut() {
    setIsClocking(true);
    const result = await clockOut();
    setIsClocking(false);

    if (!result.success) {
      toast.error(result.message);
      return;
    }

    setOpenEntry(null);
    toast.success("Clocked out.");
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <div className="flex flex-col justify-between gap-3 rounded-lg border border-hairline bg-canvas p-6">
          <div className="flex items-center justify-between gap-3">
            <span className="text-body-sm font-medium text-steel">Attendance</span>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-feature text-brand-green-dark">
              <Clock aria-hidden="true" className="h-4 w-4" />
            </span>
          </div>
          {openEntry ? (
            <p className="text-body-sm text-steel">
              Clocked in at <span className="font-medium text-ink">{formatTimeInTimezone(openEntry.clockInAt, data.organizationTimezone)}</span>
            </p>
          ) : (
            <p className="text-body-sm text-steel">You are not clocked in.</p>
          )}
          <button
            type="button"
            onClick={openEntry ? handleClockOut : handleClockIn}
            disabled={isClocking}
            className={`h-10 rounded-sm px-4 text-button-md disabled:opacity-60 ${
              openEntry ? "bg-danger-text text-on-dark" : "bg-brand-green text-on-primary"
            }`}
          >
            {isClocking ? "Please wait…" : openEntry ? "Clock out" : "Clock in"}
          </button>
        </div>

        <StatCard
          label="Pending requests"
          value={data.pendingRequestsCount}
          icon={CalendarClock}
          href="/time-off"
        />
        <StatCard
          label="Onboarding tasks"
          value={data.onboardingTasks.length}
          icon={CheckSquare}
          href="/onboarding"
          description="Incomplete"
        />
      </div>

      <section className="flex flex-col gap-6 rounded-lg border border-hairline bg-canvas p-6">
        <h2 className="text-heading-5 text-ink">My leave balances</h2>
        <LeaveBalanceOverviewChart balances={data.leaveBalances} />
        <MyLeaveBalances balances={data.leaveBalances} />
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="flex flex-col gap-4">
          <h2 className="text-heading-5 text-ink">Upcoming approved leave</h2>
          {data.upcomingApprovedLeave.length === 0 ? (
            <p className="text-body-sm text-steel">No upcoming approved leave.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-hairline-soft rounded-none border border-hairline">
              {data.upcomingApprovedLeave.map((request) => (
                <li key={request.id} className="flex items-center justify-between px-4 py-3">
                  <span className="text-body-sm font-medium text-ink">{request.leaveTypeName}</span>
                  <span className="text-body-sm text-steel">
                    {request.startDate} – {request.endDate}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="flex flex-col gap-4">
          <h2 className="text-heading-5 text-ink">Assigned onboarding tasks</h2>
          {data.onboardingTasks.length === 0 ? (
            <p className="text-body-sm text-steel">No open onboarding tasks.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-hairline-soft rounded-none border border-hairline">
              {data.onboardingTasks.map((task) => (
                <li key={task.id} className="flex items-center justify-between px-4 py-3">
                  <span className="text-body-sm font-medium text-ink">{task.title}</span>
                  <span
                    className={`text-caption font-semibold uppercase ${
                      ONBOARDING_TASK_STATUS_TONE[task.status] === "danger" ? "text-danger-text" : "text-steel"
                    }`}
                  >
                    {ONBOARDING_TASK_STATUS_LABELS[task.status]}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-heading-5 text-ink">Who&apos;s out this month</h2>
          <Link href="/time-off" className="flex items-center gap-1 text-body-sm text-brand-green-dark hover:underline">
            <LinkPendingIcon icon={<Users aria-hidden="true" className="h-4 w-4" />} />
            View all
          </Link>
        </div>
        {data.whoIsOut.length === 0 ? (
          <p className="text-body-sm text-steel">No one is out this month.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-hairline-soft rounded-none border border-hairline">
            {data.whoIsOut.slice(0, 5).map((entry, index) => (
              <li key={`${entry.employeeId}-${index}`} className="flex items-center justify-between px-4 py-3">
                <span className="text-body-sm font-medium text-ink">{entry.employeeName}</span>
                <span className="text-body-sm text-steel">
                  {entry.startDate} – {entry.endDate}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <RecentAnnouncementsWidget announcements={data.recentAnnouncements} organizationTimezone={data.organizationTimezone} />
        <UpcomingBirthdaysWidget entries={data.upcomingBirthdays} />
      </div>
    </div>
  );
}
