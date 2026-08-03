"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import type { SelectProps } from "@/types/ui";

export function Select<T extends string>({ id, value, options, onChange, disabled, hasError, className }: SelectProps<T>) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const selected = options.find((option) => option.value === value);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setIsOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  return (
    <div ref={containerRef} className={`relative${className ? ` ${className}` : ""}`}>
      <button
        type="button"
        id={id}
        disabled={disabled}
        onClick={() => setIsOpen((open) => !open)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className={`flex h-11 w-full min-w-0 items-center justify-between gap-3 rounded-sm border bg-canvas px-3 text-body-md text-ink transition-colors hover:border-steel focus:border-brand-green-dark focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 ${
          hasError ? "border-danger-text" : "border-hairline-strong"
        }`}
      >
        <span className="min-w-0 flex-1 truncate text-left" title={selected?.label}>
          {selected?.label ?? "Select…"}
        </span>
        <ChevronDown
          aria-hidden="true"
          className={`h-4 w-4 shrink-0 text-steel transition-transform duration-150 ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      {isOpen ? (
        <ul
          role="listbox"
          className="absolute z-10 mt-1 w-full overflow-hidden rounded-sm border border-hairline bg-canvas py-1 shadow-lg"
        >
          {options.map((option) => (
            <li key={option.value} role="option" aria-selected={option.value === value}>
              <button
                type="button"
                onClick={() => {
                  onChange(option.value);
                  setIsOpen(false);
                }}
                title={option.label}
                className={`flex w-full items-center truncate px-3 py-2.5 text-left text-body-sm transition-colors hover:bg-surface ${
                  option.value === value ? "bg-surface-feature font-medium text-brand-green-dark" : "text-ink"
                }`}
              >
                {option.label}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
