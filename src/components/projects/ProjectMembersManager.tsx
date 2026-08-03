"use client";

import { Loader2, Trash2, UserPlus, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { addProjectMemberAction, getAssignableEmployeesAction, removeProjectMemberAction } from "@/actions/projects";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { EmployeeAvatar } from "@/components/shared/EmployeeAvatar";
import { EmptyState } from "@/components/shared/EmptyState";
import { Select } from "@/components/shared/Select";
import type { AssignableEmployeeItem, ProjectMemberItem } from "@/types/project";

function splitName(fullName: string): [string, string] {
  const [first, ...rest] = fullName.split(" ");
  return [first ?? "", rest.join(" ")];
}

interface ProjectMembersManagerProps {
  projectId: string;
  initialMembers: ProjectMemberItem[];
}

export function ProjectMembersManager({ projectId, initialMembers }: ProjectMembersManagerProps) {
  const [members, setMembers] = useState(initialMembers);
  const [assignable, setAssignable] = useState<AssignableEmployeeItem[]>([]);
  const [isLoadingAssignable, setIsLoadingAssignable] = useState(true);
  const [selectedId, setSelectedId] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [removeTarget, setRemoveTarget] = useState<ProjectMemberItem | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);

  useEffect(() => {
    getAssignableEmployeesAction().then((result) => {
      setIsLoadingAssignable(false);
      if (result.success) {
        setAssignable(result.data ?? []);
      } else {
        toast.error(result.message);
      }
    });
  }, []);

  const memberIds = new Set(members.map((member) => member.employeeId));
  const availableOptions = assignable.filter((employee) => !memberIds.has(employee.id));

  async function handleAdd() {
    if (!selectedId) return;
    setIsAdding(true);
    const result = await addProjectMemberAction(projectId, selectedId);
    setIsAdding(false);

    if (!result.success) {
      toast.error(result.message);
      return;
    }

    const added = assignable.find((employee) => employee.id === selectedId);
    if (added) {
      setMembers((current) => [...current, { employeeId: added.id, name: added.name, avatarUrl: added.avatarUrl }]);
    }
    setSelectedId("");
    toast.success("Member added.");
  }

  async function handleRemove() {
    if (!removeTarget) return;
    setIsRemoving(true);
    const result = await removeProjectMemberAction(projectId, removeTarget.employeeId);
    setIsRemoving(false);

    if (!result.success) {
      toast.error(result.message);
      return;
    }

    setMembers((current) => current.filter((member) => member.employeeId !== removeTarget.employeeId));
    setRemoveTarget(null);
    toast.success("Member removed.");
  }

  return (
    <div className="flex flex-col gap-5 rounded-lg border border-hairline bg-canvas p-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-heading-5 text-ink">Members</h2>
        <p className="text-body-sm text-steel">People who can be assigned tasks on this project.</p>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        {isLoadingAssignable ? (
          <div className="flex h-11 w-full items-center gap-2 rounded-sm border border-hairline-strong bg-surface-soft px-3 text-body-sm text-steel sm:max-w-80">
            <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
            Loading employees…
          </div>
        ) : (
          <Select
            id="project-member-select"
            value={selectedId}
            onChange={setSelectedId}
            className="w-full sm:max-w-80"
            options={[
              { value: "", label: "Select an employee…" },
              ...availableOptions.map((employee) => ({
                value: employee.id,
                label: employee.departmentName ? `${employee.name} — ${employee.departmentName}` : employee.name,
              })),
            ]}
          />
        )}
        <button
          type="button"
          onClick={handleAdd}
          disabled={!selectedId || isAdding}
          className="flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-sm bg-brand-green px-4 text-button-md text-on-primary disabled:opacity-60"
        >
          {isAdding ? (
            <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
          ) : (
            <UserPlus aria-hidden="true" className="h-4 w-4" />
          )}
          {isAdding ? "Adding…" : "Add"}
        </button>
      </div>

      {members.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No members yet"
          description="Add employees above so they can be assigned tasks on this project."
        />
      ) : (
        <ul className="flex flex-col divide-y divide-hairline-soft rounded-none border border-hairline">
          {members.map((member) => {
            const [firstName, lastName] = splitName(member.name);
            return (
              <li key={member.employeeId} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <EmployeeAvatar avatarUrl={member.avatarUrl} firstName={firstName} lastName={lastName} size="sm" />
                  <span className="text-body-sm font-medium text-ink">{member.name}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setRemoveTarget(member)}
                  aria-label={`Remove ${member.name}`}
                  className="flex h-8 w-8 items-center justify-center rounded-sm text-steel hover:bg-surface hover:text-danger-text"
                >
                  <Trash2 aria-hidden="true" className="h-4 w-4" />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDialog
        open={removeTarget !== null}
        title="Remove this member?"
        description={removeTarget ? `${removeTarget.name} will no longer be able to be assigned tasks on this project.` : undefined}
        confirmLabel="Remove"
        tone="danger"
        isConfirming={isRemoving}
        onConfirm={handleRemove}
        onCancel={() => setRemoveTarget(null)}
      />
    </div>
  );
}
