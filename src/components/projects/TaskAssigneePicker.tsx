"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import { getAssignableEmployeesAction } from "@/actions/projects";
import { EmployeeAvatar } from "@/components/shared/EmployeeAvatar";
import type { AssignableEmployeeItem } from "@/types/project";

function splitName(fullName: string): [string, string] {
  const [first, ...rest] = fullName.split(" ");
  return [first ?? "", rest.join(" ")];
}

interface TaskAssigneePickerProps {
  selectedIds: string[];
  onChange: (ids: string[]) => void;
}

export function TaskAssigneePicker({ selectedIds, onChange }: TaskAssigneePickerProps) {
  const [options, setOptions] = useState<AssignableEmployeeItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAssignableEmployeesAction().then((result) => {
      setLoading(false);
      if (result.success) {
        setOptions(result.data ?? []);
      } else {
        toast.error(result.message);
      }
    });
  }, []);

  function toggle(id: string) {
    onChange(selectedIds.includes(id) ? selectedIds.filter((existing) => existing !== id) : [...selectedIds, id]);
  }

  if (loading) {
    return <p className="text-body-sm text-steel">Loading employees…</p>;
  }

  if (options.length === 0) {
    return <p className="text-body-sm text-steel">No employees available to assign.</p>;
  }

  return (
    <ul className="flex max-h-48 flex-col gap-1 overflow-y-auto rounded-sm border border-hairline-strong p-2">
      {options.map((option) => {
        const [firstName, lastName] = splitName(option.name);
        const checked = selectedIds.includes(option.id);
        return (
          <li key={option.id}>
            <label className="flex cursor-pointer items-center gap-2.5 rounded-sm px-2 py-1.5 hover:bg-surface">
              <input type="checkbox" checked={checked} onChange={() => toggle(option.id)} />
              <EmployeeAvatar avatarUrl={option.avatarUrl} firstName={firstName} lastName={lastName} size="sm" />
              <span className="text-body-sm text-ink">{option.name}</span>
              {option.departmentName ? <span className="ml-auto text-caption text-steel">{option.departmentName}</span> : null}
            </label>
          </li>
        );
      })}
    </ul>
  );
}
