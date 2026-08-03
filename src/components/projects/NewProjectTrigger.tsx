"use client";

import { Plus } from "lucide-react";
import { useState } from "react";

import { NewProjectDialog } from "@/components/projects/NewProjectDialog";

export function NewProjectTrigger() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-10 items-center gap-2 rounded-sm bg-brand-green px-4 text-button-md text-on-primary"
      >
        <Plus aria-hidden="true" className="h-4 w-4" />
        New project
      </button>

      <NewProjectDialog open={open} onClose={() => setOpen(false)} />
    </>
  );
}
