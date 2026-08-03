"use client";

import { Check } from "lucide-react";

import type { FeedbackTagListItem } from "@/types/feedback";

interface FeedbackTagPickerProps {
  tags: FeedbackTagListItem[];
  value: string[];
  onChange: (value: string[]) => void;
  max: number;
}

export function FeedbackTagPicker({ tags, value, onChange, max }: FeedbackTagPickerProps) {
  function toggle(tagId: string) {
    if (value.includes(tagId)) {
      onChange(value.filter((id) => id !== tagId));
      return;
    }
    if (value.length >= max) return;
    onChange([...value, tagId]);
  }

  if (tags.length === 0) {
    return <p className="text-body-sm text-steel">No tags configured yet.</p>;
  }

  return (
    <div role="group" aria-label="Tags" className="flex flex-wrap gap-2">
      {tags.map((tag) => {
        const isSelected = value.includes(tag.id);
        const isDisabled = !isSelected && value.length >= max;

        return (
          <button
            key={tag.id}
            type="button"
            onClick={() => toggle(tag.id)}
            disabled={isDisabled}
            aria-pressed={isSelected}
            className={`flex items-center gap-1 rounded-full border px-3 py-1.5 text-caption font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
              isSelected
                ? "border-brand-green-dark bg-surface-feature text-brand-green-dark"
                : "border-hairline text-steel hover:bg-surface"
            }`}
          >
            {isSelected ? <Check aria-hidden="true" className="h-3 w-3" /> : null}
            {tag.name}
          </button>
        );
      })}
    </div>
  );
}
