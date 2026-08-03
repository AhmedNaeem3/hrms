"use client";

import type { DataTableProps } from "@/types/ui";

export function DataTable<T>({
  columns,
  rows,
  getRowKey,
  onRowClick,
  emptyMessage = "No results found.",
  isLoading = false,
  skeletonRowCount = 5,
}: DataTableProps<T>) {
  return (
    <div className="overflow-x-auto rounded-none border border-hairline">
      <table aria-busy={isLoading} className="w-full text-left text-body-sm">
        {isLoading ? <caption className="sr-only">Loading…</caption> : null}
        <thead className="bg-forest-900 text-caption font-semibold uppercase text-on-dark-muted">
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={`px-4 py-3${column.headerClassName ? ` ${column.headerClassName}` : ""}`}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-hairline-soft">
          {isLoading
            ? Array.from({ length: skeletonRowCount }).map((_, rowIndex) => (
                <tr key={`skeleton-${rowIndex}`} aria-hidden="true">
                  {columns.map((column) => (
                    <td
                      key={column.key}
                      className={`px-4 py-3${column.cellClassName ? ` ${column.cellClassName}` : ""}`}
                    >
                      <div className="h-4 w-full max-w-40 animate-pulse rounded-xs bg-hairline-soft" />
                    </td>
                  ))}
                </tr>
              ))
            : rows.map((row) => {
                const rowKey = getRowKey(row);
                return (
                  <tr
                    key={rowKey}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    className={onRowClick ? "cursor-pointer hover:bg-surface" : undefined}
                  >
                    {columns.map((column) => (
                      <td
                        key={column.key}
                        className={`px-4 py-3${column.cellClassName ? ` ${column.cellClassName}` : ""}`}
                      >
                        {column.render(row)}
                      </td>
                    ))}
                  </tr>
                );
              })}
          {!isLoading && rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-4 py-8 text-center text-steel">
                {emptyMessage}
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
    </div>
  );
}
