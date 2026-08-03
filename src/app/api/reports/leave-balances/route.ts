import { listLeaveBalanceReportForExport } from "@/actions/reports";
import { requirePermission } from "@/lib/auth/guards";
import { toCsv } from "@/lib/reports/csv";
import type { LeaveBalanceListItem } from "@/types/leave";
import { canViewReports } from "@/utils/permissions";
import { leaveBalanceReportFiltersSchema } from "@/utils/validations";

export async function GET(request: Request) {
  await requirePermission(canViewReports);

  const { searchParams } = new URL(request.url);
  const parsed = leaveBalanceReportFiltersSchema.safeParse({
    departmentId: searchParams.get("departmentId") || undefined,
    locationId: searchParams.get("locationId") || undefined,
    year: searchParams.get("year") || undefined,
  });

  if (!parsed.success) {
    return new Response("Invalid filters", { status: 400 });
  }

  const rows = await listLeaveBalanceReportForExport(parsed.data);

  const csv = toCsv<LeaveBalanceListItem>(rows, [
    { header: "Employee", value: (row) => row.employeeName },
    { header: "Leave type", value: (row) => row.leaveTypeName },
    { header: "Year", value: (row) => row.year },
    { header: "Allocated", value: (row) => row.allocatedDays },
    { header: "Used", value: (row) => row.usedDays },
    { header: "Pending", value: (row) => row.pendingDays },
    { header: "Adjustment", value: (row) => row.adjustmentDays },
    { header: "Available", value: (row) => row.availableDays },
  ]);

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="leave-balance-report.csv"',
    },
  });
}
