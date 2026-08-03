import type { OrgChartEmployee, OrgChartData, OrgChartNode } from "@/types/employee";

function displayName(employee: OrgChartEmployee): string {
  return employee.preferredName ? `${employee.preferredName} ${employee.lastName}` : `${employee.firstName} ${employee.lastName}`;
}

function sortChildren(node: OrgChartNode): void {
  node.children.sort((a, b) => displayName(a).localeCompare(displayName(b)));
  node.children.forEach(sortChildren);
}

export function buildOrgChart(employees: OrgChartEmployee[]): OrgChartData {
  const nodeMap = new Map<string, OrgChartNode>();
  for (const employee of employees) {
    nodeMap.set(employee.id, { ...employee, children: [] });
  }

  const cycleMemberIds = new Set<string>();
  const cycles: OrgChartData["warnings"]["cycles"] = [];
  const seenCycleKeys = new Set<string>();

  function detectCycleFrom(startId: string): void {
    const path: string[] = [];
    const visited = new Set<string>();
    let currentId: string | null = startId;

    while (currentId) {
      if (visited.has(currentId)) {
        const cycleStartIndex = path.indexOf(currentId);
        const cycleIds = path.slice(cycleStartIndex);
        const key = [...cycleIds].sort().join(",");
        if (!seenCycleKeys.has(key)) {
          seenCycleKeys.add(key);
          cycles.push({ employeeIds: cycleIds, names: cycleIds.map((id) => displayName(nodeMap.get(id)!)) });
        }
        cycleIds.forEach((id) => cycleMemberIds.add(id));
        return;
      }
      visited.add(currentId);
      path.push(currentId);
      const employee = nodeMap.get(currentId);
      const managerId = employee?.managerEmployeeId ?? null;
      currentId = managerId && nodeMap.has(managerId) ? managerId : null;
    }
  }

  for (const employee of employees) {
    if (employee.managerEmployeeId && nodeMap.has(employee.managerEmployeeId)) {
      detectCycleFrom(employee.id);
    }
  }

  const roots: OrgChartNode[] = [];
  const danglingManagerIds: string[] = [];
  const noManagerIds: string[] = [];

  for (const employee of employees) {
    const node = nodeMap.get(employee.id)!;
    const managerId = employee.managerEmployeeId;

    if (managerId === null) {
      roots.push(node);
      noManagerIds.push(employee.id);
      continue;
    }

    if (!nodeMap.has(managerId)) {
      roots.push(node);
      danglingManagerIds.push(employee.id);
      continue;
    }

    if (cycleMemberIds.has(employee.id)) {

      roots.push(node);
      continue;
    }

    nodeMap.get(managerId)!.children.push(node);
  }

  const orphanIds = noManagerIds.length > 1 ? [...danglingManagerIds, ...noManagerIds] : danglingManagerIds;

  roots.sort((a, b) => displayName(a).localeCompare(displayName(b)));
  roots.forEach(sortChildren);

  return {
    roots,
    warnings: { cycles, orphanIds },
    totalCount: employees.length,
  };
}
