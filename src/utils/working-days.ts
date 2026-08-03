import type { WeekdayNumber } from "@/enums";

function toIsoWeekday(date: Date): WeekdayNumber {
  const jsDay = date.getUTCDay();
  return (jsDay === 0 ? 7 : jsDay) as WeekdayNumber;
}

function parseIsoDateUtc(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

export function calculateWorkingDays(
  startDate: string,
  endDate: string,
  workingDays: WeekdayNumber[],
): number {
  const workingDaySet = new Set(workingDays);
  const start = parseIsoDateUtc(startDate);
  const end = parseIsoDateUtc(endDate);

  let count = 0;
  for (let current = start; current.getTime() <= end.getTime(); current = new Date(current.getTime() + 86_400_000)) {
    if (workingDaySet.has(toIsoWeekday(current))) {
      count += 1;
    }
  }

  return count;
}
