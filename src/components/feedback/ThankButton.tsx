"use client";

import { Heart } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { toggleFeedbackThanksAction } from "@/actions/feedback";

interface ThankButtonProps {
  feedbackEntryId: string;
  thanked: boolean;
  count: number;
}

export function ThankButton({ feedbackEntryId, thanked, count }: ThankButtonProps) {
  const [isThanked, setIsThanked] = useState(thanked);
  const [thanksCount, setThanksCount] = useState(count);
  const [isPending, setIsPending] = useState(false);

  async function handleClick() {
    if (isPending) return;
    setIsPending(true);

    const nextThanked = !isThanked;
    setIsThanked(nextThanked);
    setThanksCount((current) => current + (nextThanked ? 1 : -1));

    const result = await toggleFeedbackThanksAction(feedbackEntryId);
    setIsPending(false);

    if (!result.success || !result.data) {
      setIsThanked(!nextThanked);
      setThanksCount((current) => current + (nextThanked ? -1 : 1));
      toast.error(!result.success ? result.message : "Could not update. Please try again.");
      return;
    }

    setIsThanked(result.data.thanked);
    setThanksCount(result.data.thanksCount);
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isPending}
      aria-pressed={isThanked}
      aria-label={isThanked ? "Remove thanks" : "Say thanks"}
      className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-caption font-medium transition-colors duration-150 ${
        isThanked ? "border-warning-text/30 bg-warning-bg text-warning-text" : "border-hairline text-steel hover:bg-surface"
      }`}
    >
      <Heart
        aria-hidden="true"
        className={`h-3.5 w-3.5 transition-transform duration-150 ${isThanked ? "scale-110 fill-current" : "scale-100"}`}
      />
      {thanksCount > 0 ? thanksCount : "Thank"}
    </button>
  );
}
