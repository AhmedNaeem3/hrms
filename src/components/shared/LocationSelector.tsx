"use client";

import type { EntitySelectorProps } from "@/types/ui";

import { Select } from "./Select";
import { useActiveOptions } from "./use-active-options";

export function LocationSelector({
  id,
  value,
  onChange,
  disabled,
  placeholder = "No location",
  hasError,
}: EntitySelectorProps) {
  const { options, isLoading } = useActiveOptions("locations");

  return (
    <Select
      id={id}
      value={value ?? ""}
      disabled={disabled ?? isLoading}
      hasError={hasError}
      onChange={(next) => onChange(next || null)}
      className="min-w-52"
      options={[
        { value: "", label: isLoading ? "Loading…" : placeholder },
        ...options.map((option) => ({ value: option.id, label: option.name })),
      ]}
    />
  );
}
