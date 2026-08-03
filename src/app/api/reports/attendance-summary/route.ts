import { listAttendanceSummaryReportForExport } from "@/actions/reports";
import { requirePermission } from "@/lib/auth/guards";
import { toCsv } from "@/lib/reports/csv";
import type { AttendanceSummaryRow } from "@/types/report";
import { canViewReports } from "@/utils/permissions";
import { attendanceSummaryReportFiltersSchema } from "@/utils/validations";

function formatMinutes(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}h ${minutes}m`;
}

export async function GET(request: Request) {
  await requirePermission(canViewReports);

  const { searchParams } = new URL(request.url);
  const parsed = attendanceSummaryReportFiltersSchema.safeParse({
    departmentId: searchParams.get("departmentId") || undefined,
    locationId: searchParams.get("locationId") || undefined,
    dateFrom: searchParams.get("dateFrom") || undefined,
    dateTo: searchParams.get("dateTo") || undefined,
  });

  if (!parsed.success) {
    return new Response("Invalid filters", { status: 400 });
  }

  const rows = await listAttendanceSummaryReportForExport(parsed.data);

  const csv = toCsv<AttendanceSummaryRow>(rows, [
    { header: "Employee", value: (row) => row.employeeName },
    { header: "Department", value: (row) => row.departmentName },
    { header: "Days present", value: (row) => row.daysPresent },
    { header: "Total hours", value: (row) => formatMinutes(row.totalMinutes) },
  ]);

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="attendance-summary-report.csv"',
    },
  });
}
