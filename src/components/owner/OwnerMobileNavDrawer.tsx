"use client";

import { useEffect, useRef } from "react";

import type { OwnerMobileNavDrawerProps } from "@/types/layout";

import { OwnerSidebar } from "./OwnerSidebar";

export function OwnerMobileNavDrawer({ open, onClose }: OwnerMobileNavDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialogEl = dialogRef.current;
    if (!dialogEl) return;

    if (open && !dialogEl.open) {
      dialogEl.showModal();
    } else if (!open && dialogEl.open) {
      dialogEl.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
      aria-label="Owner navigation menu"
      className="fixed inset-y-0 left-0 m-0 h-full max-h-none w-72 max-w-[85vw] bg-forest-900 p-0 backdrop:bg-ink/40 lg:hidden"
    >
      <OwnerSidebar onNavigate={onClose} />
    </dialog>
  );
}
