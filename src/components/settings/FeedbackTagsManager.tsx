"use client";

import { Ban, Pencil, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { setFeedbackTagActive } from "@/actions/feedback";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { StatusBadge } from "@/components/shared/StatusBadge";
import type { FeedbackTagRow } from "@/types/feedback";

import { FeedbackTagFormDialog } from "./FeedbackTagFormDialog";

interface FeedbackTagsManagerProps {
  tags: FeedbackTagRow[];
}

export function FeedbackTagsManager({ tags }: FeedbackTagsManagerProps) {
  const router = useRouter();
  const [editing, setEditing] = useState<FeedbackTagRow | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [pendingToggle, setPendingToggle] = useState<FeedbackTagRow | null>(null);
  const [isToggling, setIsToggling] = useState(false);

  function openCreate() {
    setEditing(null);
    setIsFormOpen(true);
  }

  function openEdit(tag: FeedbackTagRow) {
    setEditing(tag);
    setIsFormOpen(true);
  }

  async function handleToggleConfirm() {
    if (!pendingToggle) return;

    setIsToggling(true);
    const nextActive = !pendingToggle.is_active;
    const result = await setFeedbackTagActive(pendingToggle.id, nextActive);
    setIsToggling(false);
    setPendingToggle(null);

    if (!result.success) {
      toast.error(result.message);
      return;
    }

    toast.success(nextActive ? "Tag reactivated." : "Tag deactivated.");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={openCreate}
          className="h-10 rounded-sm bg-brand-green px-4 text-button-md text-on-primary"
        >
          Add tag
        </button>
      </div>

      <div className="overflow-x-auto rounded-none border border-hairline">
        <table className="w-full text-left text-body-sm">
          <thead className="bg-hairline-soft text-caption font-semibold uppercase text-slate">
            <tr>
              <th scope="col" className="px-4 py-3">
                Name
              </th>
              <th scope="col" className="px-4 py-3">
                Status
              </th>
              <th scope="col" className="px-4 py-3 text-right">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-hairline-soft">
            {tags.map((tag) => (
              <tr key={tag.id}>
                <td className="px-4 py-3 text-ink">{tag.name}</td>
                <td className="px-4 py-3">
                  <StatusBadge label={tag.is_active ? "Active" : "Inactive"} tone={tag.is_active ? "success" : "neutral"} />
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(tag)}
                      aria-label={`Edit ${tag.name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-sm text-brand-green-dark hover:bg-surface"
                    >
                      <Pencil aria-hidden="true" className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingToggle(tag)}
                      aria-label={tag.is_active ? `Deactivate ${tag.name}` : `Reactivate ${tag.name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-sm text-danger-text hover:bg-surface"
                    >
                      {tag.is_active ? (
                        <Ban aria-hidden="true" className="h-4 w-4" />
                      ) : (
                        <RotateCcw aria-hidden="true" className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {tags.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-4 py-8 text-center text-steel">
                  No tags yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <FeedbackTagFormDialog
        open={isFormOpen}
        tag={editing}
        onClose={() => setIsFormOpen(false)}
        onSaved={() => {
          setIsFormOpen(false);
          router.refresh();
        }}
      />

      <ConfirmDialog
        open={pendingToggle !== null}
        title={pendingToggle?.is_active ? "Deactivate tag?" : "Reactivate tag?"}
        description={
          pendingToggle?.is_active
            ? `"${pendingToggle.name}" will no longer be selectable for new feedback. Existing feedback keeps its tags.`
            : `"${pendingToggle?.name}" will become selectable again.`
        }
        confirmLabel={pendingToggle?.is_active ? "Deactivate" : "Reactivate"}
        tone={pendingToggle?.is_active ? "danger" : "default"}
        isConfirming={isToggling}
        onConfirm={handleToggleConfirm}
        onCancel={() => setPendingToggle(null)}
      />
    </div>
  );
}
