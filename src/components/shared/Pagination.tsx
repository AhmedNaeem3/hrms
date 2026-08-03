"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState, type SubmitEvent } from "react";

import type { PaginationProps } from "@/types/ui";

function getPageNumbers(current: number, total: number): (number | "ellipsis")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }

  const pages = new Set<number>([1, total, current]);
  if (current > 1) pages.add(current - 1);
  if (current < total) pages.add(current + 1);

  const sorted = [...pages].sort((a, b) => a - b);
  const result: (number | "ellipsis")[] = [];
  sorted.forEach((value, index) => {
    if (index > 0 && value - sorted[index - 1] > 1) {
      result.push("ellipsis");
    }
    result.push(value);
  });
  return result;
}

export function Pagination({ page, pageSize, totalCount, onPageChange, itemLabel = "Items" }: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));

  const [syncedPage, setSyncedPage] = useState(page);
  const [goToValue, setGoToValue] = useState(String(page));
  if (page !== syncedPage) {
    setSyncedPage(page);
    setGoToValue(String(page));
  }

  function handleGoToSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const target = Number(goToValue);
    if (Number.isInteger(target) && target >= 1 && target <= totalPages) {
      onPageChange(target);
    } else {
      setGoToValue(String(page));
    }
  }

  const pageNumbers = getPageNumbers(page, totalPages);

  return (
    <nav aria-label="Pagination" className="flex flex-col items-center gap-3">
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          aria-label="Previous page"
          className="flex h-9 w-9 items-center justify-center rounded-sm text-ink hover:bg-surface disabled:cursor-not-allowed disabled:text-steel disabled:opacity-40"
        >
          <ChevronLeft aria-hidden="true" className="h-4 w-4" />
        </button>

        {pageNumbers.map((entry, index) =>
          entry === "ellipsis" ? (
            <span key={`ellipsis-${index}`} className="px-1 text-body-sm text-steel">
              …
            </span>
          ) : (
            <button
              key={entry}
              type="button"
              onClick={() => onPageChange(entry)}
              aria-current={entry === page ? "page" : undefined}
              className={`flex h-9 w-9 items-center justify-center rounded-sm text-body-sm ${
                entry === page
                  ? "border border-ink font-semibold text-ink"
                  : "border border-transparent text-steel hover:bg-surface"
              }`}
            >
              {entry}
            </button>
          ),
        )}

        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          aria-label="Next page"
          className="flex h-9 w-9 items-center justify-center rounded-sm text-ink hover:bg-surface disabled:cursor-not-allowed disabled:text-steel disabled:opacity-40"
        >
          <ChevronRight aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-4 text-body-sm text-steel">
        <span>
          Total {itemLabel}: {totalCount}
        </span>
        <form onSubmit={handleGoToSubmit} className="flex items-center gap-2">
          <label htmlFor="pagination-go-to-page" className="text-body-sm text-steel">
            Go to Page:
          </label>
          <input
            id="pagination-go-to-page"
            type="number"
            min={1}
            max={totalPages}
            value={goToValue}
            onChange={(event) => setGoToValue(event.target.value)}
            className="h-9 w-16 rounded-none border border-hairline-strong bg-canvas px-2 text-center text-body-sm text-ink"
          />
        </form>
      </div>
    </nav>
  );
}
