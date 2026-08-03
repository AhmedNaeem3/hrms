import type { LeaveBalanceListItem } from "@/types/leave";

interface LeaveBalanceCardProps {
  balance: LeaveBalanceListItem;
}

export function LeaveBalanceCard({ balance }: LeaveBalanceCardProps) {
  const accent = balance.leaveTypeName.toLowerCase().includes("sick")
    ? "from-emerald-500 to-teal-600"
    : "from-sky-500 to-blue-600";

  return (
    <div className="overflow-hidden rounded-xl border border-hairline bg-white shadow-sm">
      <div className={`h-1.5 bg-linear-to-r ${accent}`} />
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-body-sm font-semibold text-ink">{balance.leaveTypeName}</p>
            <p className="mt-1 text-heading-4 text-ink">{balance.availableDays}</p>
          </div>
          <div className="rounded-full bg-surface-feature px-2.5 py-1 text-caption font-medium text-brand-green-dark">
            {balance.availableDays > 0 ? "Available" : "Used up"}
          </div>
        </div>

        <p className="mt-2 text-caption text-steel">days available</p>

        <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg border border-hairline bg-surface px-3 py-3">
          <div>
            <p className="text-[11px] uppercase tracking-wide text-steel">Allocated</p>
            <p className="mt-1 text-body-sm font-semibold text-ink">{balance.allocatedDays}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wide text-steel">Used</p>
            <p className="mt-1 text-body-sm font-semibold text-ink">{balance.usedDays}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wide text-steel">Pending</p>
            <p className="mt-1 text-body-sm font-semibold text-ink">{balance.pendingDays}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
