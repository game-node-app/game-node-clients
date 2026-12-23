import { DiaryBackdrop } from "#@/components/activity/diary/DiaryBackdrop";
import { buildPresenterComponent } from "#@/context";
import { cn } from "#@/util";
import type { PropsWithChildren } from "react";

export interface ActivityDiaryCardProps extends PropsWithChildren {
  /** `compact` is for small news (badges, follows). */
  weight: "featured" | "regular" | "compact";
  /** Whose profile cover goes behind the entry. */
  authorId: string;
}

/** Frame of a diary entry; theme screen packs can restyle it. */
const DEFAULT_ActivityDiaryCard = ({
  weight,
  authorId,
  children,
}: ActivityDiaryCardProps) => (
  <article
    data-slot={"activity-diary-card"}
    data-weight={weight}
    className={cn(
      "relative isolate flex w-full min-w-0 flex-col gap-3 overflow-hidden rounded-lg bg-paper-2",
      weight === "compact" ? "px-3 py-2" : "p-3 sm:p-4",
    )}
  >
    <DiaryBackdrop userId={authorId} />
    {children}
  </article>
);

const ActivityDiaryCard = buildPresenterComponent(
  "ActivityDiaryCard",
  DEFAULT_ActivityDiaryCard,
);

export { ActivityDiaryCard };
