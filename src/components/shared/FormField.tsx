import { cloneElement, isValidElement, type ReactElement } from "react";

import type { FormFieldProps } from "@/types/ui";

export function FormField({ label, htmlFor, error, required, children }: FormFieldProps) {
  const errorId = `${htmlFor}-error`;

  const field =
    error && isValidElement(children)
      ? cloneElement(children as ReactElement<{ className?: string; "aria-invalid"?: boolean }>, {
          className: `${(children.props as { className?: string }).className ?? ""} border-danger-text focus:border-danger-text`.trim(),
          "aria-invalid": true,
        })
      : children;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-body-sm font-medium text-ink">
        {label}
        {required ? (
          <span aria-hidden="true" className="text-danger-text">
            {" "}
            *
          </span>
        ) : null}
      </label>
      {field}
      {error ? (
        <p id={errorId} role="alert" className="text-caption text-danger-text">
          {error}
        </p>
      ) : null}
    </div>
  );
}
