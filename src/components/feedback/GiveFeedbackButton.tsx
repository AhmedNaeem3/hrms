"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { GiveFeedbackDrawer } from "@/components/feedback/GiveFeedbackDrawer";

interface GiveFeedbackButtonProps {
  defaultToEmployeeId?: string;
  defaultToEmployeeLabel?: string;
  label?: string;
}

export function GiveFeedbackButton({ defaultToEmployeeId, defaultToEmployeeLabel, label = "Give feedback" }: GiveFeedbackButtonProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-10 items-center gap-2 rounded-sm bg-brand-green px-4 text-button-md text-on-primary"
      >
        <Plus aria-hidden="true" className="h-4 w-4" />
        {label}
      </button>
      <GiveFeedbackDrawer
        open={open}
        onClose={() => setOpen(false)}
        onSaved={() => {
          setOpen(false);
          router.refresh();
        }}
        defaultToEmployeeId={defaultToEmployeeId}
        defaultToEmployeeLabel={defaultToEmployeeLabel}
      />
    </>
  );
}
