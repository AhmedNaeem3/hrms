import type { LeaveBalanceFigures } from "@/types/leave";

export function calculateAvailableBalance({
  allocatedDays,
  adjustmentDays,
  usedDays,
  pendingDays,
}: LeaveBalanceFigures): number {
  return allocatedDays + adjustmentDays - usedDays - pendingDays;
}

export function hasSufficientBalance({
  available,
  requestedDays,
  allowNegativeBalance,
}: {
  available: number;
  requestedDays: number;
  allowNegativeBalance: boolean;
}): boolean {
  return allowNegativeBalance || available >= requestedDays;
}
