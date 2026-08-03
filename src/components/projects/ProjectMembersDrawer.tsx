"use client";

import { Drawer } from "@/components/shared/Drawer";
import { EmployeeAvatar } from "@/components/shared/EmployeeAvatar";
import type { ProjectMemberItem } from "@/types/project";

function splitName(fullName: string): [string, string] {
  const [first, ...rest] = fullName.split(" ");
  return [first ?? "", rest.join(" ")];
}

interface ProjectMembersDrawerProps {
  open: boolean;
  members: ProjectMemberItem[];
  onClose: () => void;
}

export function ProjectMembersDrawer({ open, members, onClose }: ProjectMembersDrawerProps) {
  return (
    <Drawer open={open} title="Members" description={`${members.length} ${members.length === 1 ? "person" : "people"} on this project`} onClose={onClose}>
      {members.length === 0 ? (
        <p className="text-body-sm text-steel">No members yet.</p>
      ) : (
        <ul className="flex flex-col gap-1">
          {members.map((member) => {
            const [firstName, lastName] = splitName(member.name);
            return (
              <li key={member.employeeId} className="flex items-center gap-3 rounded-sm px-2 py-2.5 hover:bg-surface">
                <EmployeeAvatar avatarUrl={member.avatarUrl} firstName={firstName} lastName={lastName} size="sm" />
                <span className="text-body-sm text-ink">{member.name}</span>
              </li>
            );
          })}
        </ul>
      )}
    </Drawer>
  );
}
