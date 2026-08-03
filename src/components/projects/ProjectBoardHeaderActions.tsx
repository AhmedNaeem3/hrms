"use client";

import { Settings, Users } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { ProjectMembersDrawer } from "@/components/projects/ProjectMembersDrawer";
import { StatusBadge } from "@/components/shared/StatusBadge";
import type { ProjectLifecycle } from "@/enums";
import type { ProjectMemberItem } from "@/types/project";

interface ProjectBoardHeaderActionsProps {
  projectId: string;
  status: ProjectLifecycle;
  members: ProjectMemberItem[];
  canManage: boolean;
}

export function ProjectBoardHeaderActions({ projectId, status, members, canManage }: ProjectBoardHeaderActionsProps) {
  const [membersOpen, setMembersOpen] = useState(false);

  return (
    <div className="flex items-center gap-3">
      <StatusBadge label={status === "ACTIVE" ? "Active" : "Archived"} tone={status === "ACTIVE" ? "success" : "neutral"} />

      <button
        type="button"
        onClick={() => setMembersOpen(true)}
        className="flex h-10 items-center gap-1.5 rounded-sm border border-hairline-strong px-3 text-button-md text-ink hover:bg-surface"
      >
        <Users aria-hidden="true" className="h-4 w-4" />
        Members
        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-hairline-soft px-1.5 text-caption font-medium text-steel">
          {members.length}
        </span>
      </button>

      {canManage ? (
        <Link
          href={`/projects/${projectId}/settings`}
          aria-label="Project settings"
          className="flex h-10 w-10 items-center justify-center rounded-sm border border-hairline-strong text-ink hover:bg-surface"
        >
          <Settings aria-hidden="true" className="h-4 w-4" />
        </Link>
      ) : null}

      <ProjectMembersDrawer open={membersOpen} members={members} onClose={() => setMembersOpen(false)} />
    </div>
  );
}
