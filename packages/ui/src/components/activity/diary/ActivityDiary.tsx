import { useI18nContext, useTranslation } from "@repo/locales";
import { ActivityResponseDto as Activity } from "@repo/wrapper/server";
import { useMemo, useState } from "react";
import { ActivityDiaryEntry } from "./ActivityDiaryEntry";
import { buildActivityDiary, getDayKey } from "./diaryModel";

/** The feed as a diary: one section per day, one entry per story. */
export function ActivityDiary({
  activities,
}: {
  activities: readonly Activity[];
}) {
  const { t } = useTranslation();
  const { language } = useI18nContext();
  const days = useMemo(() => buildActivityDiary(activities), [activities]);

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

  return days.map((day) => (
    <section key={day.key} className={"flex w-full flex-col gap-2"}>
      {day.date && (
        <h2
          className={
            "m-0 pt-2 text-xs font-bold tracking-wide text-muted uppercase"
          }
        >
          {day.key === today
            ? t("activity.diary.today")
            : day.key === yesterday
              ? t("activity.diary.yesterday")
              : formatter.format(day.date)}
        </h2>
      )}
      {day.groups.map((group) => (
        <ActivityDiaryEntry key={group.id} group={group} />
      ))}
    </section>
  ));
}
