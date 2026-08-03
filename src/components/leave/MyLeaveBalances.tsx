"use client";

import { useEffect, useState } from "react";

import { getMyLeaveBalancesAction } from "@/actions/leave";
import { LoadingSkeleton } from "@/components/shared/LoadingSkeleton";
import type { LeaveBalanceListItem, MyLeaveBalancesProps } from "@/types/leave";

import { LeaveBalanceCard } from "./LeaveBalanceCard";

export function MyLeaveBalances({ balances: initialBalances }: MyLeaveBalancesProps) {
  const [balances, setBalances] = useState<LeaveBalanceListItem[]>(initialBalances ?? []);
  const [isLoading, setIsLoading] = useState(initialBalances === undefined);

  useEffect(() => {
    if (initialBalances !== undefined) return;

    getMyLeaveBalancesAction().then((result) => {
      setIsLoading(false);
      if (result.success && result.data) {
        setBalances(result.data);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <LoadingSkeleton key={index} variant="card" />
        ))}
      </div>
    );
  }

  if (balances.length === 0) {
    return <p className="text-body-sm text-steel">No leave balances have been allocated yet.</p>;
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {balances.map((balance) => (
        <LeaveBalanceCard key={balance.id} balance={balance} />
      ))}
    </div>
  );
}
