import { useUserId } from "#@/components/auth/hooks/useUserId";
import { useOwnCollectionEntryForGameId } from "#@/components/collection/collection-entry/hooks/useOwnCollectionEntryForGameId";
import { GamePanel } from "#@/components/game/info/layout/GamePanel";
import { GameProgressBar } from "#@/components/game/info/layout/GameProgressBar";
import { useReviewForUserIdAndGameId } from "#@/components/review/hooks/useReviewForUserIdAndGameId";
import { cn } from "#@/util";
import { useTranslation } from "@repo/locales";
import { IconCheck, IconPlus, IconStar } from "@tabler/icons-react";
import { ReactNode } from "react";

/**
 * XP granted per activity, mirroring the server's
 * `LevelActivitiesToIncreaseAmountMap` (game-node-server `src/level`).
 */
export const OVERVIEW_XP_AWARDS = {
  collectionEntry: 30,
  review: 75,
  finished: 30,
} as const;

export const OVERVIEW_XP_TOTAL = Object.values(OVERVIEW_XP_AWARDS).reduce(
  (total, xp) => total + xp,
  0,
);

export interface GameInfoOverviewProgressProps {
  gameId: number;
  className?: string;
}

type ProgressStepKey = "added" | "reviewed" | "finished";

interface ProgressStep {
  key: ProgressStepKey;
  done: boolean;
  icon: ReactNode;
  xp: number;
}

const STEP_LABEL_KEYS = {
  added: "game.progress.added",
  reviewed: "game.progress.reviewed",
  finished: "game.progress.finished",
} as const;

const STEP_DESCRIPTION_KEYS = {
  added: "game.page.overview.progressAddedDesc",
  reviewed: "game.page.overview.progressReviewedDesc",
  finished: "game.page.overview.progressFinishedDesc",
} as const;

/**
 * "Seu progresso" panel (signed-in viewers): XP balance, progress bar and the
 * added → reviewed → finished steps.
 */
export function GameInfoOverviewProgress({
  gameId,
  className,
}: GameInfoOverviewProgressProps) {
  const { t } = useTranslation();
  const userId = useUserId();
  const collectionEntry = useOwnCollectionEntryForGameId(gameId).data;
  const review = useReviewForUserIdAndGameId(userId, gameId).data;

  if (!userId) return null;

  const isAdded = collectionEntry != undefined;
  const isReviewed = review != undefined;
  const isFinished = collectionEntry?.finishedAt != undefined;

  const steps: ProgressStep[] = [
    {
      key: "added",
      done: isAdded,
      icon: <IconPlus size={18} aria-hidden />,
      xp: OVERVIEW_XP_AWARDS.collectionEntry,
    },
    {
      key: "reviewed",
      done: isReviewed,
      icon: <IconStar size={18} aria-hidden />,
      xp: OVERVIEW_XP_AWARDS.review,
    },
    {
      key: "finished",
      done: isFinished,
      icon: <IconCheck size={18} aria-hidden />,
      xp: OVERVIEW_XP_AWARDS.finished,
    },
  ];

  const earnedXp = steps.reduce(
    (total, step) => (step.done ? total + step.xp : total),
    0,
  );
  const xpLabel = t("game.page.overview.progressXp", {
    current: earnedXp,
    total: OVERVIEW_XP_TOTAL,
  });

  return (
    <div className={className} data-slot="overview-progress">
      <GamePanel
        title={t("game.progress.yourProgress")}
        action={
          <span className="text-[13px] font-medium text-brand">{xpLabel}</span>
        }
        contentClassName="gap-3 lg:gap-4"
      >
        <GameProgressBar
          value={(earnedXp / OVERVIEW_XP_TOTAL) * 100}
          height={4}
          label={xpLabel}
        />
        <div
          className="grid grid-cols-3 gap-2 lg:gap-4"
          data-slot="overview-progress-steps"
        >
          {steps.map((step) => (
            <div
              key={step.key}
              className="flex min-w-0 flex-col items-start gap-1 lg:gap-1.5"
              data-slot={`overview-progress-step-${step.key}`}
              data-done={step.done ? "true" : "false"}
            >
              <span
                className={cn(
                  "flex size-9 shrink-0 items-center justify-center rounded-full text-emphasis",
                  step.done ? "bg-brand" : "bg-nav-raised",
                )}
              >
                {step.done ? step.icon : <IconCheck size={18} aria-hidden />}
              </span>
              <span className="text-[14px] font-semibold text-foreground lg:text-[15px]">
                {t(STEP_LABEL_KEYS[step.key])}
              </span>
              <span className="hidden text-[13px] text-dimmed-2 lg:block">
                {t(STEP_DESCRIPTION_KEYS[step.key])}
              </span>
              <span
                className={cn(
                  "text-[12px] font-medium lg:text-[13px]",
                  step.done ? "text-brand" : "text-dimmed-1",
                )}
              >
                {t("game.progress.xpGained", { xp: step.xp })}
              </span>
            </div>
          ))}
        </div>
      </GamePanel>
    </div>
  );
}
