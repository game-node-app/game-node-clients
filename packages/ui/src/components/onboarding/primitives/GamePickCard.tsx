import { IconCheck, IconPlus, IconStar } from "@tabler/icons-react";
import { cn } from "#@/util";
import type { OnboardingGamePickState } from "../types";
import classes from "./GamePickCard.module.css";

export interface GamePickCardProps {
  name: string;
  coverUrl: string;
  state: OnboardingGamePickState;
  /** Badge text of the selected/favorite states (e.g. Playing, Finished). */
  statusLabel?: string;
  onToggle: () => void;
  onOpenOptions?: () => void;
  /** Accessible name of the options button. */
  optionsLabel: string;
  /** Marker of a game that is already in the viewer's library. */
  libraryLabel?: string;
  compact?: boolean;
  className?: string;
}

/**
 * A game of the picker: the cover is the toggle (`aria-pressed`), and the badge
 * is a separate button that opens the status options - never nested inside the
 * cover button. The first favorite gets the brand border; pressing is springy.
 */
export function GamePickCard({
  name,
  coverUrl,
  state,
  statusLabel,
  onToggle,
  onOpenOptions,
  optionsLabel,
  libraryLabel,
  compact = false,
  className,
}: GamePickCardProps) {
  const isDefault = state === "default";
  const isSelected = state === "selected";
  const isFavorite = state === "favorite";

  const badgeStateClass = isFavorite
    ? classes.badgeFavorite
    : isSelected
      ? classes.badgeSelected
      : classes.badgeDefault;

  const badgeContent = (
    <>
      <span className={classes.badgeIcon} aria-hidden="true">
        {isFavorite ? (
          <IconStar size={12} fill="currentColor" stroke={0} />
        ) : isSelected ? (
          <IconCheck size={12} stroke={2.4} />
        ) : (
          <IconPlus size={14} stroke={2.2} />
        )}
      </span>
      {!isDefault && statusLabel ? (
        <span className={classes.badgeLabel}>{statusLabel}</span>
      ) : null}
    </>
  );

  return (
    <div className={cn(classes.card, compact && classes.compact, className)}>
      <div
        className={cn(
          classes.coverWrap,
          isFavorite
            ? classes.coverFavorite
            : isSelected
              ? classes.coverSelected
              : classes.coverDefault,
        )}
      >
        <button
          type="button"
          className={classes.coverButton}
          aria-pressed={!isDefault}
          aria-label={name}
          onClick={onToggle}
        >
          <img
            alt=""
            className={classes.coverImage}
            src={coverUrl}
            loading="lazy"
            decoding="async"
            draggable={false}
          />
          <span className={classes.scrim} aria-hidden="true" />
        </button>

        {libraryLabel ? (
          <span className={classes.libraryMarker}>{libraryLabel}</span>
        ) : null}

        {onOpenOptions ? (
          <button
            type="button"
            className={cn(classes.badge, badgeStateClass)}
            aria-label={optionsLabel}
            onClick={onOpenOptions}
          >
            {badgeContent}
          </button>
        ) : (
          <span className={cn(classes.badge, badgeStateClass)}>
            {badgeContent}
          </span>
        )}
      </div>

      <p className={cn(classes.name, !isDefault && classes.nameActive)}>
        {name}
      </p>
    </div>
  );
}
