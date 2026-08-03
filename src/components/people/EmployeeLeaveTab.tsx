import { MyLeaveBalances } from "@/components/leave/MyLeaveBalances";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { LEAVE_REQUEST_STATUS_LABELS, LEAVE_REQUEST_STATUS_TONE } from "@/constants";
import type { EmployeeLeaveTabProps } from "@/types/employee";

export function EmployeeLeaveTab({ balances, requests }: EmployeeLeaveTabProps) {
  return (
    <div className="flex flex-col divide-y divide-hairline-soft rounded-lg border border-hairline bg-canvas p-6 sm:p-8">
      <div className="flex flex-col gap-4 pb-8">
        <h3 className="text-body-md font-semibold text-ink">Balances</h3>
        <MyLeaveBalances balances={balances} />
      </div>

      <div className="flex flex-col gap-4 pt-8">
        <h3 className="text-body-md font-semibold text-ink">Request history</h3>
        {requests.length === 0 ? (
          <p className="text-body-sm text-steel">No leave requests yet.</p>
        ) : (
          <div className="overflow-x-auto rounded-none border border-hairline">
            <table className="w-full text-left text-body-sm">
              <thead className="bg-hairline-soft text-caption font-semibold uppercase text-slate">
                <tr>
                  <th scope="col" className="px-4 py-3">
                    Leave type
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Dates
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Days
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline-soft">
                {requests.map((request) => (
                  <tr key={request.id}>
                    <td className="px-4 py-3 text-ink">{request.leaveTypeName}</td>
                    <td className="px-4 py-3 text-steel">
                      {request.startDate} – {request.endDate}
                    </td>
                    <td className="px-4 py-3 text-steel">{request.requestedDays}</td>
                    <td className="px-4 py-3">
                      <StatusBadge
                        label={LEAVE_REQUEST_STATUS_LABELS[request.status]}
                        tone={LEAVE_REQUEST_STATUS_TONE[request.status]}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
