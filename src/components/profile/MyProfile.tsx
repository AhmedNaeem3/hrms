"use client";

import {
  Briefcase,
  Building2,
  Calendar,
  Clock,
  Globe,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Users,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useState } from "react";

import { EmployeeAvatarUploader } from "@/components/people/EmployeeAvatarUploader";
import { EmployeePersonalFormDialog } from "@/components/people/EmployeePersonalFormDialog";
import { EmployeeAvatar } from "@/components/shared/EmployeeAvatar";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { EMPLOYMENT_STATUS_LABELS, EMPLOYMENT_STATUS_TONE, EMPLOYMENT_TYPE_LABELS } from "@/constants";
import type { MyProfileProps } from "@/types/profile";
import { WEEKDAYS } from "@/utils/weekdays";

function formatDate(value: string | null | undefined): string | null {
  if (!value) return null;
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
}

function Field({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-soft text-steel">
        <Icon aria-hidden="true" className="h-4 w-4" />
      </span>
      <div className="flex flex-col">
        <span className="text-caption font-semibold uppercase tracking-wide text-steel">{label}</span>
        <span className="text-body-md text-ink">{value ?? "—"}</span>
      </div>
    </div>
  );
}

export function MyProfile({ employee, organization, manager, stats }: MyProfileProps) {
  const router = useRouter();
  const [isEditOpen, setIsEditOpen] = useState(false);

  const workingDayLabels = WEEKDAYS.filter((day) => organization.workingDays.includes(day.value)).map(
    (day) => day.shortLabel,
  );

  return (
    <div className="flex flex-col gap-6">
      {}
      <div className="flex flex-col gap-6 rounded-lg border border-hairline bg-canvas p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div className="flex flex-col items-center gap-4 sm:flex-row">
          <EmployeeAvatarUploader
            employeeId={employee.id}
            firstName={employee.firstName}
            lastName={employee.lastName}
            avatarUrl={employee.avatarUrl}
            onUploaded={() => router.refresh()}
          />
          <div className="flex flex-col items-center gap-1.5 sm:items-start">
            <h2 className="text-heading-3 text-ink">
              {employee.firstName} {employee.lastName}
            </h2>
            {employee.preferredName ? <p className="text-body-sm text-steel">“{employee.preferredName}”</p> : null}
            <p className="text-body-sm text-steel">
              {employee.jobTitleName ?? "No job title"}
              {employee.departmentName ? ` · ${employee.departmentName}` : ""}
            </p>
            <StatusBadge
              label={EMPLOYMENT_STATUS_LABELS[employee.employmentStatus]}
              tone={EMPLOYMENT_STATUS_TONE[employee.employmentStatus]}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsEditOpen(true)}
          className="flex h-10 items-center justify-center gap-2 rounded-sm border border-hairline-strong px-4 text-button-md text-ink"
        >
          <Pencil aria-hidden="true" className="h-4 w-4" />
          Edit my details
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main column */}
        <div className="flex flex-col gap-6 lg:col-span-2">
          <section className="flex flex-col gap-5 rounded-lg border border-hairline bg-canvas p-6 sm:p-8">
            <h3 className="text-heading-5 text-ink">Personal information</h3>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Field icon={Mail} label="Work email" value={employee.workEmail} />
              <Field icon={Phone} label="Work phone" value={employee.workPhone} />
              <Field icon={Mail} label="Personal email" value={employee.personalEmail} />
              <Field icon={Phone} label="Personal phone" value={employee.personalPhone} />
              <Field icon={Calendar} label="Date of birth" value={formatDate(employee.dateOfBirth)} />
              <Field
                icon={MapPin}
                label="Address"
                value={[employee.addressLine1, employee.city, employee.region, employee.countryCode]
                  .filter(Boolean)
                  .join(", ") || null}
              />
            </div>

            <div className="border-t border-hairline-soft pt-5">
              <h4 className="mb-4 text-body-sm font-semibold text-ink">Emergency contact</h4>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <Field icon={Users} label="Name" value={employee.emergencyContactName} />
                <Field icon={Users} label="Relationship" value={employee.emergencyContactRelationship} />
                <Field icon={Phone} label="Phone" value={employee.emergencyContactPhone} />
              </div>
            </div>
          </section>

          <section className="flex flex-col gap-5 rounded-lg border border-hairline bg-canvas p-6 sm:p-8">
            <h3 className="text-heading-5 text-ink">Employment</h3>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Field icon={Briefcase} label="Employee number" value={employee.employeeNumber} />
              <Field icon={Briefcase} label="Employment type" value={EMPLOYMENT_TYPE_LABELS[employee.employmentType]} />
              <Field icon={Building2} label="Department" value={employee.departmentName} />
              <Field icon={Briefcase} label="Job title" value={employee.jobTitleName} />
              <Field icon={MapPin} label="Location" value={employee.locationName} />
              <Field icon={Calendar} label="Join date" value={formatDate(employee.joinDate)} />
              {employee.salary != null ? (
                <Field icon={Briefcase} label="Salary" value={employee.salary.toLocaleString()} />
              ) : null}
            </div>
          </section>
        </div>

        {/* Sidebar */}
        <div className="flex flex-col gap-6">
          <section className="flex flex-col gap-4 rounded-lg border border-hairline bg-canvas p-6">
            <h3 className="text-heading-5 text-ink">Organization</h3>
            <div className="flex items-center gap-3">
              <EmployeeAvatar avatarUrl={organization.logoUrl} firstName={organization.name} lastName="" size="md" />
              <div className="flex flex-col">
                <span className="text-body-md font-medium text-ink">{organization.name}</span>
                {organization.countryCode ? <span className="text-caption text-steel">{organization.countryCode}</span> : null}
              </div>
            </div>
            <div className="flex flex-col gap-3 border-t border-hairline-soft pt-4">
              {organization.website ? (
                <div className="flex items-center gap-2 text-body-sm text-ink">
                  <Globe aria-hidden="true" className="h-4 w-4 shrink-0 text-steel" />
                  <a href={organization.website} target="_blank" rel="noreferrer" className="truncate hover:underline">
                    {organization.website}
                  </a>
                </div>
              ) : null}
              {organization.email ? (
                <div className="flex items-center gap-2 text-body-sm text-ink">
                  <Mail aria-hidden="true" className="h-4 w-4 shrink-0 text-steel" />
                  <span className="truncate">{organization.email}</span>
                </div>
              ) : null}
              <div className="flex items-center gap-2 text-body-sm text-ink">
                <Clock aria-hidden="true" className="h-4 w-4 shrink-0 text-steel" />
                <span>{organization.timezone}</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {workingDayLabels.map((label) => (
                  <span
                    key={label}
                    className="rounded-full bg-surface-feature px-2 py-0.5 text-caption font-medium text-brand-green-dark"
                  >
                    {label}
                  </span>
                ))}
              </div>
            </div>
          </section>

          <section className="flex flex-col gap-3 rounded-lg border border-hairline bg-canvas p-6">
            <h3 className="text-heading-5 text-ink">At a glance</h3>
            <Link href="/time-off" className="flex items-center justify-between rounded-sm px-2 py-2 hover:bg-surface">
              <span className="text-body-sm text-steel">Leave days available</span>
              <span className="text-body-md font-semibold text-ink">{stats.leaveDaysAvailable}</span>
            </Link>
            <Link href="/time-off" className="flex items-center justify-between rounded-sm px-2 py-2 hover:bg-surface">
              <span className="text-body-sm text-steel">Pending leave requests</span>
              <span className="text-body-md font-semibold text-ink">{stats.pendingLeaveRequestsCount}</span>
            </Link>
            <Link href="/onboarding" className="flex items-center justify-between rounded-sm px-2 py-2 hover:bg-surface">
              <span className="text-body-sm text-steel">Onboarding tasks open</span>
              <span className="text-body-md font-semibold text-ink">{stats.incompleteOnboardingTasksCount}</span>
            </Link>
          </section>

          {manager ? (
            <section className="flex flex-col gap-3 rounded-lg border border-hairline bg-canvas p-6">
              <h3 className="text-heading-5 text-ink">Your manager</h3>
              <Link href={`/people/${manager.id}`} className="flex items-center gap-3 rounded-sm p-2 hover:bg-surface">
                <EmployeeAvatar avatarUrl={manager.avatarUrl} firstName={manager.name.split(" ")[0] ?? ""} lastName={manager.name.split(" ").slice(1).join(" ")} size="md" />
                <div className="flex flex-col">
                  <span className="text-body-md font-medium text-ink">{manager.name}</span>
                  {manager.jobTitleName ? <span className="text-caption text-steel">{manager.jobTitleName}</span> : null}
                </div>
              </Link>
            </section>
          ) : null}
        </div>
      </div>

      <EmployeePersonalFormDialog
        open={isEditOpen}
        employee={employee}
        variant="self"
        onClose={() => setIsEditOpen(false)}
        onSaved={() => {
          setIsEditOpen(false);
          router.refresh();
        }}
      />
    </div>
  );
}
