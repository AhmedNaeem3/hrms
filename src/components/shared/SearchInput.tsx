"use client";

import { Search, X } from "lucide-react";
import type { SubmitEvent } from "react";

import type { SearchInputProps } from "@/types/ui";

export function SearchInput({
  value,
  onChange,
  onSubmit,
  onClear,
  placeholder = "Search…",
  ariaLabel,
}: SearchInputProps) {
  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit();
  }

  const hasQuery = value.length > 0;

  return (
    <form role="search" onSubmit={handleSubmit} className="flex gap-2">
      <div className="relative flex-1">
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-steel"
        />
        <input
          type="search"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          aria-label={ariaLabel}
          className="h-11 w-full rounded-none border border-hairline-strong bg-canvas pl-9 pr-3 text-body-md text-ink"
        />
      </div>
      <button
        type="submit"
        className="flex h-11 shrink-0 items-center rounded-r-sm border border-hairline-strong bg-surface-soft px-4 text-button-md text-ink hover:bg-surface"
      >
        Search
      </button>
      <button
        type="button"
        onClick={onClear}
        disabled={!hasQuery}
        className="flex h-11 shrink-0 items-center gap-1 rounded-sm px-3 text-button-md text-steel hover:bg-surface hover:text-ink disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
      >
        <X aria-hidden="true" className="h-4 w-4" />
        Clear
      </button>
    </form>
  );
}
