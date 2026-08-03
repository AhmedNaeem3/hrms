"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import type { DrawerProps } from "@/types/ui";

const TRANSITION_MS = 250;

export function Drawer({ open, title, description, onClose, children, widthClassName = "w-full max-w-lg" }: DrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const dialogEl = dialogRef.current;
    if (!dialogEl) return;

    if (open && !dialogEl.open) {
      dialogEl.showModal();
      const frame = requestAnimationFrame(() => setIsVisible(true));
      return () => cancelAnimationFrame(frame);
    }

    if (!open && dialogEl.open) {
      setIsVisible(false);
      const timeout = window.setTimeout(() => dialogEl.close(), TRANSITION_MS);
      return () => window.clearTimeout(timeout);
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="fixed inset-0 m-0 h-screen max-h-none w-screen max-w-none border-0 bg-transparent p-0"
    >
      <div
        onClick={onClose}
        aria-hidden="true"
        className={`fixed inset-0 bg-ink/40 transition-opacity duration-250 ${isVisible ? "opacity-100" : "opacity-0"}`}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        className={`fixed inset-y-0 right-0 flex h-full ${widthClassName} max-w-[100vw] flex-col overflow-y-auto border-l border-hairline bg-canvas shadow-xl transition-transform duration-250 ease-out ${
          isVisible ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-hairline px-6 py-4">
          <div>
            <h2 id={titleId} className="text-heading-5 text-ink">
              {title}
            </h2>
            {description ? (
              <p id={descriptionId} className="mt-1 text-body-sm text-steel">
                {description}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm text-steel hover:bg-surface hover:text-ink"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-6">{children}</div>
      </div>
    </dialog>
  );
}
