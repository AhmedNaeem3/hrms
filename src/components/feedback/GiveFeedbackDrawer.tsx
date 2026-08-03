"use client";

import { GiveFeedbackForm } from "@/components/feedback/GiveFeedbackForm";
import { Drawer } from "@/components/shared/Drawer";

interface GiveFeedbackDrawerProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  defaultToEmployeeId?: string;
  defaultToEmployeeLabel?: string;
}

export function GiveFeedbackDrawer({
  open,
  onClose,
  onSaved,
  defaultToEmployeeId,
  defaultToEmployeeLabel,
}: GiveFeedbackDrawerProps) {
  return (
    <Drawer
      open={open}
      title="Give feedback"
      description="Recognize a teammate or share constructive feedback."
      onClose={onClose}
      widthClassName="w-full max-w-xl"
    >
      <GiveFeedbackForm
        defaultToEmployeeId={defaultToEmployeeId}
        defaultToEmployeeLabel={defaultToEmployeeLabel}
        onSaved={onSaved}
        onCancel={onClose}
      />
    </Drawer>
  );
}
