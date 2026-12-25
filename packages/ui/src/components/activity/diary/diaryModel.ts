import type { ActivityGroupDto } from "@repo/wrapper/server";

export interface DiaryDay {
  /** Local calendar day, `YYYY-MM-DD`. */
  key: string;
  groups: ActivityGroupDto[];
}

export function getDayKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/** Splits the groups (already newest first) under one heading per day. */
export function groupByDay(groups: readonly ActivityGroupDto[]): DiaryDay[] {
  const days: DiaryDay[] = [];
  for (const group of groups) {
    const last = days.at(-1);
    if (last?.key === group.day) last.groups.push(group);
    else days.push({ key: group.day, groups: [group] });
  }
  return days;
}
