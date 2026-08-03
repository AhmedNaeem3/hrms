"use client";

import { AlertTriangle, ChevronDown, ChevronRight, Plus, Users } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { OrgChartEmployeeDrawer } from "@/components/people/OrgChartEmployeeDrawer";
import { EmployeeAvatar } from "@/components/shared/EmployeeAvatar";
import { EmptyState } from "@/components/shared/EmptyState";
import type { OrgChartEmployee, OrgChartNode, OrgChartProps } from "@/types/employee";

const DEFAULT_EXPANDED_DEPTH = 2;

function displayName(employee: OrgChartEmployee): string {
  return employee.preferredName ?? employee.firstName;
}

function TreeNode({
  node,
  depth,
  onSelect,
}: {
  node: OrgChartNode;
  depth: number;
  onSelect: (employee: OrgChartEmployee) => void;
}) {
  const [expanded, setExpanded] = useState(depth < DEFAULT_EXPANDED_DEPTH);
  const hasChildren = node.children.length > 0;

  return (
    <div>
      <div className="flex items-center gap-1.5 py-1">
        {hasChildren ? (
          <button
            type="button"
            onClick={() => setExpanded((value) => !value)}
            aria-expanded={expanded}
            aria-label={expanded ? `Collapse ${displayName(node)}'s reports` : `Expand ${displayName(node)}'s reports`}
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-sm text-steel hover:bg-surface hover:text-ink"
          >
            {expanded ? (
              <ChevronDown aria-hidden="true" className="h-4 w-4" />
            ) : (
              <ChevronRight aria-hidden="true" className="h-4 w-4" />
            )}
          </button>
        ) : (
          <span className="h-6 w-6 shrink-0" aria-hidden="true" />
        )}

        <button
          type="button"
          onClick={() => onSelect(node)}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-sm px-2 py-1.5 text-left hover:bg-surface"
        >
          <EmployeeAvatar avatarUrl={node.avatarUrl} firstName={node.firstName} lastName={node.lastName} size="sm" />
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-body-sm font-semibold text-ink">
              {displayName(node)} {node.lastName}
            </span>
            <span className="truncate text-caption text-steel">
              {node.jobTitleName ?? "No job title"}
              {node.departmentName ? ` · ${node.departmentName}` : ""}
            </span>
          </span>
          {hasChildren ? (
            <span className="ml-auto shrink-0 rounded-full bg-surface-soft px-2 py-0.5 text-caption font-semibold text-steel">
              {node.children.length}
            </span>
          ) : null}
        </button>
      </div>

      {hasChildren && expanded ? (
        <div className="ml-3 flex flex-col border-l border-hairline pl-3">
          {node.children.map((child) => (
            <TreeNode key={child.id} node={child} depth={depth + 1} onSelect={onSelect} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function OrgChart({ roots, warnings, totalCount, canManageEmployees }: OrgChartProps) {
  const [selected, setSelected] = useState<OrgChartEmployee | null>(null);

  if (totalCount === 0) {
    return (
      <EmptyState
        icon={Users}
        title="No employees yet"
        description="Add your first employee to start building the org chart."
        action={
          canManageEmployees ? (
            <Link
              href="/people/new"
              className="flex h-10 items-center gap-2 rounded-sm bg-brand-green px-4 text-button-md text-on-primary"
            >
              <Plus aria-hidden="true" className="h-4 w-4" />
              Add employee
            </Link>
          ) : undefined
        }
      />
    );
  }

  const hasWarnings = warnings.cycles.length > 0 || warnings.orphanIds.length > 0;

  return (
    <div className="flex flex-col gap-4">
      {hasWarnings ? (
        <div className="flex flex-col gap-2 rounded-lg border border-warning-text/30 bg-warning-bg px-4 py-3 text-body-sm text-warning-text">
          <div className="flex items-center gap-2 font-semibold">
            <AlertTriangle aria-hidden="true" className="h-4 w-4 shrink-0" />
            Data warnings
          </div>
          {warnings.cycles.length > 0 ? (
            <p>
              {warnings.cycles.length === 1 ? "A reporting cycle was" : `${warnings.cycles.length} reporting cycles were`} detected:{" "}
              {warnings.cycles.map((cycle) => cycle.names.join(" → ")).join("; ")}. These employees are shown as
              separate top-level entries until the cycle is fixed.
            </p>
          ) : null}
          {warnings.orphanIds.length > 0 ? (
            <p>
              {warnings.orphanIds.length} {warnings.orphanIds.length === 1 ? "employee is" : "employees are"} not
              connected to the rest of the hierarchy (no manager, or a manager who is no longer active).
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="rounded-lg border border-hairline bg-canvas p-4 sm:p-6">
        <div className="flex flex-col">
          {roots.map((root) => (
            <TreeNode key={root.id} node={root} depth={0} onSelect={setSelected} />
          ))}
        </div>
      </div>

      <OrgChartEmployeeDrawer employee={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
