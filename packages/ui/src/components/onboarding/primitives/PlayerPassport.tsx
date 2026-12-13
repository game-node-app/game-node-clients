import type { ReactNode } from "react";
import { useTranslation } from "@repo/locales";
import { cn } from "#@/util";
import type {
  OnboardingCover,
  OnboardingPassportSize,
  OnboardingPassportStat,
} from "../types";
import classes from "./PlayerPassport.module.css";

export interface PlayerPassportProps {
  /** Avatar element, already sized by the caller (it is rendered in a circle). */
  avatar: ReactNode;
  username: string;
  level?: number;
  bio?: string;
  /** Address or context line, e.g. `gamenode.app/name · Steam connected`. */
  addressLabel?: string;
  stats: OnboardingPassportStat[];
  covers: OnboardingCover[];
  /** Dashed placeholder slots after the covers. */
  emptySlots: number;
  tasteTags?: string[];
  footer?: ReactNode;
  size: OnboardingPassportSize;
  className?: string;
}

/**
 * The player passport card shown in the living stage (`stage`) and as the wide
 * celebration card (`hero`). The first cover carries the brand border. A cover
 * that mounts later scales and fades in; reduced motion only fades.
 */
export function PlayerPassport({
  avatar,
  username,
  level,
  bio,
  addressLabel,
  stats,
  covers,
  emptySlots,
  tasteTags,
  footer,
  size,
  className,
}: PlayerPassportProps) {
  const { t } = useTranslation();
  const isHero = size === "hero";
  const emptySlotCount = Math.max(0, Math.round(emptySlots));

  return (
    <article
      className={cn(
        classes.passport,
        isHero ? classes.hero : classes.stage,
        className,
      )}
    >
      <div className={classes.identity}>
        <div className={classes.avatar}>{avatar}</div>
        <div className={classes.identityText}>
          <div className={classes.nameRow}>
            <span className={classes.username}>@{username}</span>
            {typeof level === "number" ? (
              <span className={classes.level}>
                {t("onboarding.common.levelShort", { level })}
              </span>
            ) : null}
          </div>
          {bio ? <p className={classes.bio}>{bio}</p> : null}
          {addressLabel ? (
            <p className={classes.address}>{addressLabel}</p>
          ) : null}
        </div>
        {isHero && stats.length > 0 ? (
          <div className={classes.heroStats}>
            {stats.map((stat) => (
              <div key={stat.label} className={classes.heroStat}>
                <span className={classes.heroValue}>{stat.value}</span>
                <span className={classes.heroLabel}>{stat.label}</span>
              </div>
            ))}
          </div>
        ) : null}
      </div>

      {!isHero && stats.length > 0 ? (
        <div className={classes.stats}>
          {stats.map((stat) => (
            <div key={stat.label} className={classes.stat}>
              <span className={classes.statValue}>{stat.value}</span>
              <span className={classes.statLabel}>{stat.label}</span>
            </div>
          ))}
        </div>
      ) : null}

      <div className={classes.shelfHeader}>
        <span className={classes.shelfTitle}>
          {t("onboarding.stage.shelfTitle")}
        </span>
        <span className={classes.shelfCaption}>
          {covers.length > 0
            ? t("onboarding.stage.shelfHighlighted", {
                count: covers.length,
              })
            : t("onboarding.stage.shelfWaiting")}
        </span>
      </div>

      <div className={classes.shelf}>
        {covers.map((cover, index) => (
          <figure
            key={cover.id}
            className={cn(classes.cover, index === 0 && classes.coverPrimary)}
          >
            <img
              alt=""
              className={classes.coverImage}
              src={cover.url}
              loading="lazy"
              decoding="async"
              draggable={false}
            />
            {isHero ? (
              <figcaption className={classes.coverName}>
                {cover.name}
              </figcaption>
            ) : null}
          </figure>
        ))}
        {Array.from({ length: emptySlotCount }, (_, index) => (
          <div
            key={`empty-slot-${index}`}
            className={classes.emptySlot}
            aria-hidden="true"
          />
        ))}
      </div>

      {tasteTags && tasteTags.length > 0 ? (
        <div className={classes.taste}>
          <span className={classes.tasteLabel}>
            {t("onboarding.stage.dnaInitial")}
          </span>
          {tasteTags.map((tag) => (
            <span key={tag} className={classes.tasteTag}>
              {tag}
            </span>
          ))}
        </div>
      ) : null}

      {footer ? <div className={classes.footer}>{footer}</div> : null}
    </article>
  );
}
