import { listHeadcountReportForExport } from "@/actions/reports";
import { EMPLOYMENT_TYPE_LABELS } from "@/constants";
import { requirePermission } from "@/lib/auth/guards";
import { toCsv } from "@/lib/reports/csv";
import type { EmployeeListItem } from "@/types/employee";
import { canViewReports } from "@/utils/permissions";
import { headcountReportFiltersSchema } from "@/utils/validations";

export async function GET(request: Request) {
  await requirePermission(canViewReports);

  const { searchParams } = new URL(request.url);
  const parsed = headcountReportFiltersSchema.safeParse({
    departmentId: searchParams.get("departmentId") || undefined,
    locationId: searchParams.get("locationId") || undefined,
    joinDateFrom: searchParams.get("joinDateFrom") || undefined,
    joinDateTo: searchParams.get("joinDateTo") || undefined,
  });

  if (!parsed.success) {
    return new Response("Invalid filters", { status: 400 });
  }

  const rows = await listHeadcountReportForExport(parsed.data);

  const csv = toCsv<EmployeeListItem>(rows, [
    { header: "Employee number", value: (row) => row.employeeNumber },
    { header: "First name", value: (row) => row.firstName },
    { header: "Last name", value: (row) => row.lastName },
    { header: "Department", value: (row) => row.departmentName },
    { header: "Job title", value: (row) => row.jobTitleName },
    { header: "Location", value: (row) => row.locationName },
    { header: "Employment type", value: (row) => EMPLOYMENT_TYPE_LABELS[row.employmentType] },
    { header: "Employment status", value: (row) => row.employmentStatus },
    { header: "Join date", value: (row) => row.joinDate },
  ]);

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="headcount-report.csv"',
    },
  });
}
