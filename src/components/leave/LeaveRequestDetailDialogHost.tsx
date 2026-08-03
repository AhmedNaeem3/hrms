"use client";

import { useRouter } from "next/navigation";

import { useLeaveRequestDeepLink } from "@/hooks/useLeaveRequestDeepLink";

import { LeaveRequestDetailDialog } from "./LeaveRequestDetailDialog";

export function LeaveRequestDetailDialogHost() {
  const router = useRouter();
  const { requestId, close } = useLeaveRequestDeepLink();

  return (
    <LeaveRequestDetailDialog
      open={requestId !== null}
      requestId={requestId}
      onClose={close}
      onDecided={() => {
        close();
        router.refresh();
      }}
    />
  );
}
