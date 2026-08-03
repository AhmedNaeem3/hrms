"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { getNewLeaveRequestContextAction } from "@/actions/leave";
import type { WeekdayNumber } from "@/enums";
import type { LeaveTypeListItem, NewLeaveRequestButtonProps } from "@/types/leave";

import { NewLeaveRequestDialog } from "./NewLeaveRequestDialog";

export function NewLeaveRequestButton({ leaveTypes: initialLeaveTypes, workingDays: initialWorkingDays }: NewLeaveRequestButtonProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [leaveTypes, setLeaveTypes] = useState<LeaveTypeListItem[] | undefined>(initialLeaveTypes);
  const [workingDays, setWorkingDays] = useState<WeekdayNumber[]>(initialWorkingDays ?? [1, 2, 3, 4, 5]);

  useEffect(() => {
    if (initialLeaveTypes !== undefined) return;

    getNewLeaveRequestContextAction().then((result) => {
      if (result.success && result.data) {
        setLeaveTypes(result.data.leaveTypes);
        setWorkingDays(result.data.workingDays);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!leaveTypes || leaveTypes.length === 0) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="h-10 rounded-sm bg-brand-green px-4 text-button-md text-on-primary"
      >
        Request leave
      </button>

      <NewLeaveRequestDialog
        open={isOpen}
        leaveTypes={leaveTypes}
        workingDays={workingDays}
        onClose={() => setIsOpen(false)}
        onSaved={() => {
          setIsOpen(false);
          router.refresh();
        }}
      />
    </>
  );
}
