"use client";

import { ChevronLeft, Search, ShieldCheck, User, Users, X } from "lucide-react";
import { useId, useRef, useState } from "react";
import { toast } from "sonner";

import { searchEmployeesForSelector } from "@/actions/employees";
import type { OrganizationRole } from "@/enums";
import type { EmployeeSelectorOption } from "@/types/employee";
import type { ManagerPickerProps } from "@/types/ui";
import { ORGANIZATION_ROLE_LABELS } from "@/utils/permissions";

const DEBOUNCE_MS = 300;

const ROLE_OPTIONS: { role: OrganizationRole; description: string; icon: typeof User }[] = [
  { role: "EMPLOYEE", description: "Search employees", icon: User },
  { role: "MANAGER", description: "Search employees with the Manager role", icon: Users },
  { role: "ADMIN", description: "Search Admins — e.g. a founder or co-founder acting as manager", icon: ShieldCheck },
];

type Step = "role" | "list";

export function ManagerPicker({ id, value, label, onChange, excludeEmployeeId, disabled, hasError }: ManagerPickerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [step, setStep] = useState<Step>("role");
  const [selectedRole, setSelectedRole] = useState<OrganizationRole | null>(null);
  const [query, setQuery] = useState("");
  const [options, setOptions] = useState<EmployeeSelectorOption[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function openDialog() {
    setStep("role");
    setSelectedRole(null);
    setQuery("");
    setOptions([]);
    dialogRef.current?.showModal();
  }

  function closeDialog() {
    dialogRef.current?.close();
  }

  function runSearch(role: OrganizationRole, term: string) {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    timeoutRef.current = setTimeout(() => {
      setIsLoading(true);
      searchEmployeesForSelector(term, excludeEmployeeId, false, role).then((result) => {
        setIsLoading(false);
        if (result.success) {
          setOptions(result.data ?? []);
        } else {
          toast.error(result.message);
        }
      });
    }, DEBOUNCE_MS);
  }

  function handleRoleSelect(role: OrganizationRole) {
    setSelectedRole(role);
    setStep("list");
    setQuery("");
    runSearch(role, "");
  }

  function handleQueryChange(next: string) {
    setQuery(next);
    if (selectedRole) runSearch(selectedRole, next);
  }

  function handleBack() {
    setStep("role");
    setSelectedRole(null);
    setQuery("");
    setOptions([]);
  }

  function handlePick(option: EmployeeSelectorOption) {
    onChange(option.id, option.label);
    closeDialog();
  }

  function handleClearSelection(event: React.MouseEvent | React.KeyboardEvent) {
    event.stopPropagation();
    onChange(null, null);
  }

  return (
    <div className="relative">
      <button
        type="button"
        id={id}
        disabled={disabled}
        onClick={openDialog}
        aria-haspopup="dialog"
        className={`flex h-11 w-full items-center justify-between gap-2 rounded-none border bg-canvas px-3 text-left text-body-md disabled:opacity-60 ${
          hasError ? "border-danger-text" : "border-hairline-strong"
        } ${value ? "text-ink" : "text-steel"}`}
      >
        <span className="truncate">{value ? label : "Select manager…"}</span>
        {value ? (
          <span
            role="button"
            tabIndex={0}
            aria-label="Clear manager"
            onClick={handleClearSelection}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                handleClearSelection(event);
              }
            }}
            className="shrink-0 rounded-sm p-0.5 text-steel hover:text-ink"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </span>
        ) : null}
      </button>

      <dialog
        ref={dialogRef}
        onCancel={(event) => {
          event.preventDefault();
          closeDialog();
        }}
        onClick={(event) => {
          if (event.target === dialogRef.current) closeDialog();
        }}
        aria-labelledby={titleId}
        className="fixed inset-0 m-auto max-h-[85vh] w-[min(28rem,calc(100vw-2rem))] overflow-y-auto rounded-none border border-hairline bg-canvas p-0 shadow-xl backdrop:bg-ink/40"
      >
        <div className="relative p-6">
          <button
            type="button"
            onClick={closeDialog}
            aria-label="Close"
            className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-sm text-steel hover:bg-surface hover:text-ink"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>

          {step === "role" ? (
            <>
              <h2 id={titleId} className="pr-8 text-heading-5 text-ink">
                Select manager
              </h2>
              <p className="mt-1 text-body-sm text-steel">Choose the role to search within.</p>
              <div className="mt-4 flex flex-col gap-2">
                {ROLE_OPTIONS.map(({ role, description, icon: Icon }) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => handleRoleSelect(role)}
                    className="flex items-start gap-3 rounded-sm border border-hairline-strong px-4 py-3 text-left hover:border-brand-green hover:bg-surface"
                  >
                    <Icon aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-steel" />
                    <span>
                      <span className="block text-body-md font-medium text-ink">{ORGANIZATION_ROLE_LABELS[role]}</span>
                      <span className="block text-body-sm text-steel">{description}</span>
                    </span>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2 pr-8">
                <button
                  type="button"
                  onClick={handleBack}
                  aria-label="Back to role selection"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm text-steel hover:bg-surface hover:text-ink"
                >
                  <ChevronLeft aria-hidden="true" className="h-4 w-4" />
                </button>
                <h2 id={titleId} className="text-heading-5 text-ink">
                  {selectedRole ? `Select ${ORGANIZATION_ROLE_LABELS[selectedRole]}` : "Select manager"}
                </h2>
              </div>

              <div className="relative mt-4">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-steel"
                />
                <input
                  type="text"
                  autoFocus
                  value={query}
                  onChange={(event) => handleQueryChange(event.target.value)}
                  placeholder="Search by name or employee number…"
                  aria-label={`Search ${selectedRole ? ORGANIZATION_ROLE_LABELS[selectedRole].toLowerCase() : ""}`}
                  className="h-11 w-full rounded-none border border-hairline-strong bg-canvas pl-9 pr-3 text-body-md text-ink"
                />
              </div>

              <ul role="listbox" aria-label="Search results" className="mt-3 max-h-72 overflow-auto">
                {isLoading ? (
                  <li className="px-3 py-2 text-body-sm text-steel">Searching…</li>
                ) : options.length === 0 ? (
                  <li className="px-3 py-2 text-body-sm text-steel">
                    No {selectedRole ? ORGANIZATION_ROLE_LABELS[selectedRole].toLowerCase() : ""} matches.
                  </li>
                ) : (
                  options.map((option) => (
                    <li key={option.id} role="option" aria-selected={option.id === value}>
                      <button
                        type="button"
                        onClick={() => handlePick(option)}
                        className="w-full rounded-sm px-3 py-2 text-left text-body-sm text-ink hover:bg-surface"
                      >
                        {option.label}
                      </button>
                    </li>
                  ))
                )}
              </ul>
            </>
          )}
        </div>
      </dialog>
    </div>
  );
}
