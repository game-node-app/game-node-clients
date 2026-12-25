import { DiaryBackdrop } from "#@/components/activity/diary/DiaryBackdrop";
import type { ActivityDiaryCardProps } from "#@/components/activity/diary/ActivityDiaryCard";
import classes from "./XboxActivityDiaryCard.module.css";

/** Diary frame with the console dashboard's focus outline. */
const XboxActivityDiaryCard = ({
  weight,
  authorId,
  children,
}: ActivityDiaryCardProps) => (
  <article
    className={classes.card}
    data-slot={"activity-diary-card"}
    data-weight={weight}
    data-xbox-activity
  >
    <DiaryBackdrop userId={authorId} />
    {children}
  </article>
);

export { XboxActivityDiaryCard };
