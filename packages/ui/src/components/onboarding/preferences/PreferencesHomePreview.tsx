import type { ReactNode } from "react";
import { useTranslation, useI18nContext } from "@repo/locales";
import { IconCheck } from "@tabler/icons-react";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { useDailyToday } from "#@/components/daily/hooks/useDailyToday";
import { useGuildOverview } from "#@/components/guild/hooks/useGuildOverview";
import { getQuestCopy } from "#@/components/guild/util/getQuestCopy";
import { useLibrarySummary } from "#@/components/library/hooks/useLibrarySummary";
import { useOnboarding } from "../context/OnboardingProvider";
import { MilestoneBanner } from "../primitives/MilestoneBanner";
import type { OnboardingFocusMode } from "../types";
import {
  getProjectedShelfGames,
  getStageMilestone,
  getStagePreviewModes,
} from "./preferencesModel";
import classes from "./PreferencesHomePreview.module.css";

type Translate = (key: string, options?: Record<string, unknown>) => string;

function modeTitle(t: Translate, mode: OnboardingFocusMode): string {
  return t(`onboarding.preferences.modes.${mode}.title`);
}

function activatedBy(t: Translate, mode: OnboardingFocusMode): string {
  return t("onboarding.preferences.preview.activatedBy", {
    mode: modeTitle(t, mode),
  });
}

interface PreviewCardProps {
  title: string;
  caption: string;
  children?: ReactNode;
}

function PreviewCard({ title, caption, children }: PreviewCardProps) {
  return (
    <article className={classes.card}>
      <div className={classes.cardCopy}>
        <p className={classes.cardTitle}>{title}</p>
        <p className={classes.cardCaption}>{caption}</p>
      </div>
      {children}
    </article>
  );
}

/** First real planned pick, the "what to play" row of the backlog preview. */
function BacklogCard({ shelfGames }: { shelfGames: number | undefined }) {
  const { t } = useTranslation();
  const { picks } = useOnboarding();
  const planned = picks.find((pick) => pick.status === "planned") ?? picks[0];
  const mode = "backlog" satisfies OnboardingFocusMode;
  const translate = t as unknown as Translate;
  const caption =
    shelfGames && shelfGames > 0
      ? `${activatedBy(translate, mode)} · ${t(
          "onboarding.preferences.preview.shelfCount",
          { count: shelfGames },
        )}`
      : activatedBy(translate, mode);

  return (
    <PreviewCard
      title={t("onboarding.home.shortcuts.backlogTitle")}
      caption={caption}
    >
      {planned ? (
        <div className={classes.gameRow}>
          {planned.coverUrl ? (
            <img
              className={classes.gameCover}
              src={planned.coverUrl}
              alt=""
              loading="lazy"
              decoding="async"
            />
          ) : null}
          <div className={classes.gameCopy}>
            <span className={classes.gameName}>{planned.name}</span>
            <span className={classes.gameMeta}>
              {t("onboarding.games.status.planned")}
            </span>
          </div>
        </div>
      ) : null}
    </PreviewCard>
  );
}

/** Journal card: how many of the marked games the draft already finished. */
function JournalCard() {
  const { t } = useTranslation();
  const { picks } = useOnboarding();
  const mode = "track" satisfies OnboardingFocusMode;

  if (picks.length === 0) return null;

  const finished = picks.filter((pick) => pick.status === "finished").length;

  return (
    <PreviewCard
      title={t("onboarding.home.shortcuts.trackTitle")}
      caption={activatedBy(t as unknown as Translate, mode)}
    >
      <div className={classes.progressRow}>
        <div className={classes.progressBar} aria-hidden="true">
          <span
            className={classes.progressFill}
            style={{ width: `${Math.round((finished / picks.length) * 100)}%` }}
          />
        </div>
        <span className={classes.progressLabel}>
          {t("onboarding.preferences.preview.finishedPicksDetail", {
            finished,
            total: picks.length,
          })}
        </span>
      </div>
    </PreviewCard>
  );
}

/** Today's Daily Nodes, with the real puzzle number. Hidden without it. */
function DailyPreviewCard() {
  const { t } = useTranslation();
  const daily = useDailyToday();
  const number = daily.data?.puzzles[0]?.number;
  const mode = "community" satisfies OnboardingFocusMode;

  if (typeof number !== "number") return null;

  return (
    <PreviewCard
      title={t("onboarding.preferences.preview.dailyNumber", { number })}
      caption={activatedBy(t as unknown as Translate, mode)}
    >
      <p className={classes.cardBody}>
        {t("onboarding.preferences.preview.dailyBody")}
      </p>
    </PreviewCard>
  );
}

/** Guild card, only with a real accepted contract and its progress. */
function GuildPreviewCard() {
  const { t } = useTranslation();
  const { language } = useI18nContext();
  const overview = useGuildOverview();
  const contract = overview.data?.activeContracts.find(
    (item) => item.progressTarget > 0,
  );
  const copy = contract ? getQuestCopy(contract, t, language) : null;

  if (!contract || !copy?.title) return null;

  const percent = Math.min(
    100,
    Math.round((contract.progressCurrent / contract.progressTarget) * 100),
  );

  return (
    <PreviewCard title={copy.title} caption={copy.description}>
      <div className={classes.progressRow}>
        <div className={classes.progressBar} aria-hidden="true">
          <span
            className={classes.progressFillBrand}
            style={{ width: `${percent}%` }}
          />
        </div>
        <span className={classes.progressLabel}>
          {t("onboarding.preferences.preview.guildProgress", {
            current: contract.progressCurrent,
            target: contract.progressTarget,
          })}
        </span>
      </div>
    </PreviewCard>
  );
}

/**
 * Live preview of the Home the choices build: the focus shortcuts, the shelf
 * it will count, today's real Daily and the inaugural milestone. Every card is
 * mounted only for the chosen modes and only when it has real data.
 */
export function PreferencesHomePreview() {
  const { t } = useTranslation();
  const userId = useUserId();
  const { covers, picks, focusModes, heroImageUrl } = useOnboarding();
  const library = useLibrarySummary({ ownerId: userId });
  const modes = getStagePreviewModes(focusModes);
  const shelfGames = getProjectedShelfGames(library.data?.total, picks.length);
  const milestone = getStageMilestone(shelfGames);
  // The shelf count is not zero while it loads: it is unknown.
  const shelfReady = !library.isPending || picks.length > 0;
  const highlight = picks.find((pick) => pick.isFavorite) ?? picks[0];
  const heroTitle = highlight?.name ?? covers[0]?.name ?? null;
  const hasMain = modes.includes("backlog") || modes.includes("track");
  const hasCommunity = modes.includes("community");

  return (
    <div className={classes.home}>
      {heroImageUrl || heroTitle || covers.length > 0 ? (
        <div className={classes.hero}>
          {heroImageUrl ? (
            <>
              <img
                className={classes.heroImage}
                src={heroImageUrl}
                alt=""
                loading="lazy"
                decoding="async"
              />
              <span className={classes.heroScrim} aria-hidden="true" />
            </>
          ) : null}
          <div className={classes.heroBody}>
            {heroTitle ? (
              <p className={classes.heroTitle}>{heroTitle}</p>
            ) : null}
            {covers.length > 0 ? (
              <div className={classes.heroCovers}>
                {covers.slice(0, 5).map((cover) => (
                  <img
                    key={cover.id}
                    className={classes.heroCover}
                    src={cover.url}
                    alt=""
                    loading="lazy"
                    decoding="async"
                  />
                ))}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {modes.length > 0 ? (
        <div
          className={[
            classes.cards,
            hasMain && hasCommunity && classes.cardsSplit,
          ]
            .filter(Boolean)
            .join(" ")}
        >
          {hasMain ? (
            <div className={classes.cardsMain}>
              {modes.includes("backlog") ? (
                <BacklogCard shelfGames={library.data?.total} />
              ) : null}
              {modes.includes("track") ? <JournalCard /> : null}
            </div>
          ) : null}
          {hasCommunity ? (
            <div className={classes.cardsSide}>
              <DailyPreviewCard />
              <GuildPreviewCard />
            </div>
          ) : null}
        </div>
      ) : (
        <p className={classes.empty}>{t("onboarding.stage.previewEmpty")}</p>
      )}

      {shelfReady ? (
        <MilestoneBanner
          state={milestone.state}
          title={
            milestone.state === "ready"
              ? t("onboarding.preferences.preview.milestoneReady")
              : t("onboarding.preferences.preview.milestoneProgress")
          }
          description={
            milestone.state === "ready"
              ? t("onboarding.preferences.preview.milestoneReadyDetail", {
                  count: milestone.count,
                })
              : t("onboarding.preferences.preview.milestoneProgressDetail", {
                  count: milestone.count,
                  total: milestone.total,
                  remaining: milestone.remaining,
                })
          }
          trailing={
            milestone.state === "ready" ? (
              <span className={classes.readyBadge}>
                <IconCheck size={12} stroke={3} aria-hidden />
                {t("onboarding.common.ok")}
              </span>
            ) : null
          }
        />
      ) : null}
    </div>
  );
}
