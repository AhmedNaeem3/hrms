"use client";

import { Clock, Loader2, Lock } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { useTransition } from "react";

import { EmployeeDocumentsTab } from "@/components/documents/EmployeeDocumentsTab";
import { FeedbackFeed } from "@/components/feedback/FeedbackFeed";
import { GiveFeedbackButton } from "@/components/feedback/GiveFeedbackButton";
import { EmployeeOnboardingTab } from "@/components/onboarding/EmployeeOnboardingTab";
import { EmployeeAvatarUploader } from "@/components/people/EmployeeAvatarUploader";
import { EmployeeLeaveTab } from "@/components/people/EmployeeLeaveTab";
import { EmployeeLifecycleTimeline } from "@/components/people/EmployeeLifecycleTimeline";
import { EmployeeAvatar } from "@/components/shared/EmployeeAvatar";
import { EmptyState } from "@/components/shared/EmptyState";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { EMPLOYMENT_STATUS_LABELS, EMPLOYMENT_STATUS_TONE, EMPLOYMENT_TYPE_LABELS } from "@/constants";
import type { EmployeeDetail, EmployeeProfileTabsProps, EmployeeTimelineEntry } from "@/types/employee";

const TABS = [
  { key: "overview", label: "Overview" },
  { key: "personal", label: "Personal" },
  { key: "employment", label: "Employment" },
  { key: "leave", label: "Leave" },
  { key: "attendance", label: "Attendance" },
  { key: "onboarding", label: "Onboarding" },
  { key: "documents", label: "Documents" },
  { key: "feedback", label: "Feedback" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

export function EmployeeProfileTabs({
  employee,
  leaveBalances,
  leaveRequests,
  timeline,
  viewerEmployeeId,
  viewerRole,
  organizationTimezone,
}: EmployeeProfileTabsProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const requestedTab = searchParams.get("tab") as TabKey | null;
  const currentTab = TABS.some((tab) => tab.key === requestedTab) ? (requestedTab as TabKey) : "overview";

  function setTab(tab: TabKey) {
    const params = new URLSearchParams(searchParams.toString());
    if (tab === "overview") {
      params.delete("tab");
    } else {
      params.set("tab", tab);
    }
    const query = params.toString();
    startTransition(() => {
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <div
        role="tablist"
        aria-label="Employee profile sections"
        className="flex flex-wrap gap-1 border-b border-hairline"
      >
        {TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            id={`tab-${tab.key}`}
            aria-selected={currentTab === tab.key}
            aria-controls={`panel-${tab.key}`}
            onClick={() => setTab(tab.key)}
            className={`border-b-2 px-4 py-2 text-button-md ${
              currentTab === tab.key
                ? "border-brand-green text-ink"
                : "border-transparent text-steel hover:text-ink"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`panel-${currentTab}`} aria-labelledby={`tab-${currentTab}`}>
        {isPending ? (
          <div
            role="status"
            aria-label="Loading"
            className="flex min-h-64 items-center justify-center rounded-lg border border-hairline bg-canvas"
          >
            <Loader2 aria-hidden="true" className="h-6 w-6 animate-spin text-steel" />
          </div>
        ) : (
          <>
            {currentTab === "overview" ? <OverviewTab employee={employee} timeline={timeline} /> : null}
            {currentTab === "personal" ? <PersonalTab employee={employee} /> : null}
            {currentTab === "employment" ? <EmploymentTab employee={employee} /> : null}
            {currentTab === "leave" ? (
              employee.visibility.canViewPrivate ? (
                <EmployeeLeaveTab balances={leaveBalances} requests={leaveRequests} />
              ) : (
                <EmptyState
                  icon={Lock}
                  title="Restricted"
                  description="You don't have permission to view this employee's leave details."
                />
              )
            ) : null}
            {currentTab === "attendance" ? (
              <EmptyState
                icon={Clock}
                title="Attendance coming soon"
                description="Attendance tracking hasn't been built yet."
              />
            ) : null}
            {currentTab === "onboarding" ? (
              <EmployeeOnboardingTab
                employeeId={employee.id}
                viewerEmployeeId={viewerEmployeeId}
                viewerRole={viewerRole}
                canAssignTemplate={employee.visibility.canAssignOnboarding}
              />
            ) : null}
            {currentTab === "documents" ? (
              employee.visibility.canViewRestricted ? (
                <EmployeeDocumentsTab employeeId={employee.id} />
              ) : (
                <EmptyState
                  icon={Lock}
                  title="Restricted"
                  description="You don't have permission to view this employee's documents."
                />
              )
            ) : null}
            {currentTab === "feedback" ? (
              <div className="flex flex-col gap-4">
                {viewerEmployeeId && viewerEmployeeId !== employee.id ? (
                  <div className="flex justify-end">
                    <GiveFeedbackButton
                      defaultToEmployeeId={employee.id}
                      defaultToEmployeeLabel={`${employee.firstName} ${employee.lastName}`}
                    />
                  </div>
                ) : null}
                <FeedbackFeed
                  kind="employee"
                  employeeId={employee.id}
                  organizationTimezone={organizationTimezone}
                  emptyTitle="No feedback yet"
                  emptyDescription="Feedback visible to you about this employee will show up here."
                />
              </div>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <dt className="text-caption font-semibold uppercase tracking-wide text-steel">{label}</dt>
      <dd className="text-body-md text-ink">{value ?? "—"}</dd>
    </div>
  );
}

function Section({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 py-8 first:pt-0 last:pb-0">
      {title ? <h3 className="text-body-md font-semibold text-ink">{title}</h3> : null}
      <dl className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">{children}</dl>
    </div>
  );
}

function formatDate(value: string | null | undefined): string | null {
  if (!value) return null;
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString();
}

function OverviewTab({ employee, timeline }: { employee: EmployeeDetail; timeline: EmployeeTimelineEntry[] }) {
  const router = useRouter();
  const canEditAvatar = employee.visibility.canEditPersonalAdmin || employee.visibility.canEditPersonalSelf;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col divide-y divide-hairline-soft rounded-lg border border-hairline bg-canvas p-6 sm:p-8">
        <div className="flex flex-col gap-4 pb-8">
          {canEditAvatar ? (
            <EmployeeAvatarUploader
              employeeId={employee.id}
              firstName={employee.firstName}
              lastName={employee.lastName}
              avatarUrl={employee.avatarUrl}
              onUploaded={() => router.refresh()}
            />
          ) : (
            <EmployeeAvatar
              avatarUrl={employee.avatarUrl}
              firstName={employee.firstName}
              lastName={employee.lastName}
              size="lg"
            />
          )}
        </div>

        <Section title="Profile">
          <Field label="Name" value={`${employee.firstName} ${employee.lastName}`} />
          <Field label="Preferred name" value={employee.preferredName} />
          <Field label="Employee number" value={employee.employeeNumber} />
          <Field label="Work email" value={employee.workEmail} />
          <Field
            label="Status"
            value={
              <StatusBadge
                label={EMPLOYMENT_STATUS_LABELS[employee.employmentStatus]}
                tone={EMPLOYMENT_STATUS_TONE[employee.employmentStatus]}
              />
            }
          />
        </Section>

        <Section title="Placement">
          <Field label="Job title" value={employee.jobTitleName} />
          <Field label="Department" value={employee.departmentName} />
          <Field label="Manager" value={employee.managerName} />
          <Field label="Location" value={employee.locationName} />
        </Section>
      </div>

      {timeline.length > 0 ? (
        <div className="rounded-lg border border-hairline bg-canvas p-6 sm:p-8">
          <h3 className="pb-6 text-body-md font-semibold text-ink">History</h3>
          <EmployeeLifecycleTimeline entries={timeline} />
        </div>
      ) : null}
    </div>
  );
}

function PersonalTab({ employee }: { employee: EmployeeDetail }) {
  if (!employee.visibility.canViewPrivate) {
    return (
      <EmptyState
        icon={Lock}
        title="Restricted"
        description="You don't have permission to view this employee's personal details."
      />
    );
  }

  return (
    <div className="flex flex-col divide-y divide-hairline-soft rounded-lg border border-hairline bg-canvas p-6 sm:p-8">
      <Section title="Contact">
        <Field label="Work phone" value={employee.workPhone} />
        <Field label="Personal email" value={employee.personalEmail} />
        <Field label="Personal phone" value={employee.personalPhone} />
        <Field label="Date of birth" value={formatDate(employee.dateOfBirth)} />
      </Section>

      <Section title="Address">
        <Field label="Address line 1" value={employee.addressLine1} />
        <Field label="Address line 2" value={employee.addressLine2} />
        <Field label="City" value={employee.city} />
        <Field label="State / region" value={employee.region} />
        <Field label="Postal code" value={employee.postalCode} />
        <Field label="Country" value={employee.countryCode} />
      </Section>

      <Section title="Emergency contact">
        <Field label="Contact name" value={employee.emergencyContactName} />
        <Field label="Relationship" value={employee.emergencyContactRelationship} />
        <Field label="Contact phone" value={employee.emergencyContactPhone} />
      </Section>
    </div>
  );
}

function EmploymentTab({ employee }: { employee: EmployeeDetail }) {
  return (
    <div className="flex flex-col divide-y divide-hairline-soft rounded-lg border border-hairline bg-canvas p-6 sm:p-8">
      <Section title="Position">
        <Field label="Department" value={employee.departmentName} />
        <Field label="Job title" value={employee.jobTitleName} />
        <Field label="Manager" value={employee.managerName} />
        <Field label="Location" value={employee.locationName} />
        <Field label="Employment type" value={EMPLOYMENT_TYPE_LABELS[employee.employmentType]} />
      </Section>

      <Section title="Status & dates">
        <Field
          label="Employment status"
          value={
            <StatusBadge
              label={EMPLOYMENT_STATUS_LABELS[employee.employmentStatus]}
              tone={EMPLOYMENT_STATUS_TONE[employee.employmentStatus]}
            />
          }
        />
        <Field label="Join date" value={formatDate(employee.joinDate)} />
        {employee.visibility.canViewPrivate ? (
          <>
            <Field label="Probation end date" value={formatDate(employee.probationEndDate)} />
            <Field label="Termination date" value={formatDate(employee.terminationDate)} />
          </>
        ) : null}
      </Section>

      {employee.visibility.canViewRestricted ? (
        <Section title="Compensation">
          <Field label="Salary" value={employee.salary != null ? employee.salary.toLocaleString() : null} />
        </Section>
      ) : null}
    </div>
  );
}
