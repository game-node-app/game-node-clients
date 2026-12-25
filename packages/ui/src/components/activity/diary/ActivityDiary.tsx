import { useI18nContext, useTranslation } from "@repo/locales";
import type { ActivityGroupDto } from "@repo/wrapper/server";
import { useState } from "react";
import { ActivityDiaryEntry } from "./ActivityDiaryEntry";
import { getDayKey, groupByDay } from "./diaryModel";

/** The feed as a diary: one section per day, one entry per story. */
export function ActivityDiary({
  groups,
}: {
  groups: readonly ActivityGroupDto[];
}) {
  const { t } = useTranslation();
  const { language } = useI18nContext();

  const [now] = useState(() => new Date());
  const today = getDayKey(now);
  const yesterday = getDayKey(
    new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1),
  );
  const formatter = new Intl.DateTimeFormat(language, {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return groupByDay(groups).map((day) => (
    <section key={day.key} className={"flex w-full flex-col gap-2"}>
      <h2
        className={
          "m-0 pt-2 text-xs font-bold tracking-wide text-muted uppercase"
        }
      >
        {day.key === today
          ? t("activity.diary.today")
          : day.key === yesterday
            ? t("activity.diary.yesterday")
            : formatter.format(new Date(`${day.key}T00:00`))}
      </h2>
      {day.groups.map((group) => (
        <ActivityDiaryEntry key={group.id} group={group} />
      ))}
    </section>
  ));
}
