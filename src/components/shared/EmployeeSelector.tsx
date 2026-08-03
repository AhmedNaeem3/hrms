"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { searchEmployeesForSelector } from "@/actions/employees";
import type { EmployeeSelectorOption } from "@/types/employee";
import type { EmployeeSelectorProps } from "@/types/ui";

const DEBOUNCE_MS = 300;

export function EmployeeSelector({
  id,
  value,
  label,
  onChange,
  excludeEmployeeId,
  disabled,
  placeholder = "Search employees…",
  hasError,
  managersOnly,
}: EmployeeSelectorProps) {
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [options, setOptions] = useState<EmployeeSelectorOption[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setQuery("");
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function runSearch(term: string) {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    timeoutRef.current = setTimeout(() => {
      setIsLoading(true);
      searchEmployeesForSelector(term, excludeEmployeeId, managersOnly).then((result) => {
        setIsLoading(false);
        if (result.success) {
          setOptions(result.data ?? []);
        }
      });
    }, DEBOUNCE_MS);
  }

  function handleFocus() {
    setIsOpen(true);
    setQuery("");
    runSearch("");
  }

  function handleQueryChange(next: string) {
    setQuery(next);
    setIsOpen(true);
    runSearch(next);
  }

  function handleSelect(option: EmployeeSelectorOption | null) {
    onChange(option?.id ?? null, option?.label ?? null);
    setQuery("");
    setIsOpen(false);
  }

  const displayValue = isOpen ? query : (label ?? "");

  return (
    <div ref={containerRef} className="relative">
      <input
        id={id}
        type="text"
        role="combobox"
        aria-expanded={isOpen}
        aria-controls={`${id}-listbox`}
        aria-invalid={hasError || undefined}
        autoComplete="off"
        disabled={disabled}
        value={displayValue}
        placeholder={value ? undefined : placeholder}
        onFocus={handleFocus}
        onChange={(event) => handleQueryChange(event.target.value)}
        className={`h-11 w-full rounded-none border bg-canvas px-3 pr-9 text-body-md text-ink disabled:opacity-60 ${
          hasError ? "border-danger-text" : "border-hairline-strong"
        }`}
      />
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-steel"
      />
      {isOpen ? (
        <ul
          id={`${id}-listbox`}
          role="listbox"
          className="absolute z-10 mt-1 max-h-60 w-full overflow-auto rounded-sm border border-hairline bg-canvas shadow-lg"
        >
          <li role="option" aria-selected={value === null}>
            <button
              type="button"
              onClick={() => handleSelect(null)}
              className="w-full px-3 py-2 text-left text-body-sm italic text-steel hover:bg-surface"
            >
              No manager
            </button>
          </li>
          {isLoading ? (
            <li className="px-3 py-2 text-body-sm text-steel">Searching…</li>
          ) : options.length === 0 ? (
            <li className="px-3 py-2 text-body-sm text-steel">No matches.</li>
          ) : (
            options.map((option) => (
              <li key={option.id} role="option" aria-selected={option.id === value}>
                <button
                  type="button"
                  onClick={() => handleSelect(option)}
                  className="w-full px-3 py-2 text-left text-body-sm text-ink hover:bg-surface"
                >
                  {option.label}
                </button>
              </li>
            ))
          )}
        </ul>
      ) : null}
    </div>
  );
}
