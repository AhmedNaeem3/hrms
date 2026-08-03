"use client";

import { Ban, Pencil, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { setLocationActive } from "@/actions/locations";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { StatusBadge } from "@/components/shared/StatusBadge";
import type { Database } from "@/types/database";
import type { LocationsManagerProps } from "@/types/location";

import { LocationFormDialog } from "./LocationFormDialog";

type LocationRow = Database["public"]["Tables"]["locations"]["Row"];

export function LocationsManager({ locations }: LocationsManagerProps) {
  const router = useRouter();
  const [editing, setEditing] = useState<LocationRow | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [pendingToggle, setPendingToggle] = useState<LocationRow | null>(null);
  const [isToggling, setIsToggling] = useState(false);

  function openCreate() {
    setEditing(null);
    setIsFormOpen(true);
  }

  function openEdit(location: LocationRow) {
    setEditing(location);
    setIsFormOpen(true);
  }

  async function handleToggleConfirm() {
    if (!pendingToggle) return;

    setIsToggling(true);
    const nextActive = !pendingToggle.is_active;
    const result = await setLocationActive(pendingToggle.id, nextActive);
    setIsToggling(false);
    setPendingToggle(null);

    if (!result.success) {
      toast.error(result.message);
      return;
    }

    toast.success(nextActive ? "Location reactivated." : "Location deactivated.");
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
          Add location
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
                City
              </th>
              <th scope="col" className="px-4 py-3">
                Country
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
            {locations.map((location) => (
              <tr key={location.id}>
                <td className="px-4 py-3 text-ink">{location.name}</td>
                <td className="px-4 py-3 text-steel">{location.city ?? "—"}</td>
                <td className="px-4 py-3 text-steel">{location.country_code ?? "—"}</td>
                <td className="px-4 py-3">
                  <StatusBadge
                    label={location.is_active ? "Active" : "Inactive"}
                    tone={location.is_active ? "success" : "neutral"}
                  />
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(location)}
                      aria-label={`Edit ${location.name}`}
                      className="flex h-8 w-8 items-center justify-center rounded-sm text-brand-green-dark hover:bg-surface"
                    >
                      <Pencil aria-hidden="true" className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingToggle(location)}
                      aria-label={
                        location.is_active
                          ? `Deactivate ${location.name}`
                          : `Reactivate ${location.name}`
                      }
                      className="flex h-8 w-8 items-center justify-center rounded-sm text-danger-text hover:bg-surface"
                    >
                      {location.is_active ? (
                        <Ban aria-hidden="true" className="h-4 w-4" />
                      ) : (
                        <RotateCcw aria-hidden="true" className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {locations.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-steel">
                  No locations yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <LocationFormDialog
        open={isFormOpen}
        location={editing}
        onClose={() => setIsFormOpen(false)}
        onSaved={() => {
          setIsFormOpen(false);
          router.refresh();
        }}
      />

      <ConfirmDialog
        open={pendingToggle !== null}
        title={pendingToggle?.is_active ? "Deactivate location?" : "Reactivate location?"}
        description={
          pendingToggle?.is_active
            ? `"${pendingToggle.name}" will no longer be selectable for new employees. Existing employees keep their current assignment.`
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
