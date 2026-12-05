import { IconCheck, IconLock, IconPlus } from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import { cn } from "#@/util";
import {
  LIBRARY_STATE_BODY_CLASS,
  LIBRARY_STATE_FRAME_CLASS,
  LIBRARY_STATE_PRIMARY_BUTTON_CLASS,
  LIBRARY_STATE_TITLE_CLASS,
} from "./statesShared";

export interface LibraryHiddenLibraryStateProps {
  /** Owner name interpolated into the copy. */
  username?: string;
  /**
   * `followers` offers the follow action; `private` only explains the
   * restriction (a private library cannot be unlocked by following).
   */
  variant?: "followers" | "private";
  onFollow?: () => void;
  /** The viewer already follows the owner: the action becomes a disabled "Following". */
  following?: boolean;
  title?: string;
  description?: string;
  className?: string;
}

/**
 * Figma "Biblioteca oculta (visitante)": the lock emblem and the copy that
 * explains the restriction, with "Seguir" when following unlocks the library.
 */
export function LibraryHiddenLibraryState({
  username,
  variant = "followers",
  onFollow,
  following = false,
  title,
  description,
  className,
}: LibraryHiddenLibraryStateProps) {
  const { t } = useTranslation();
  const isFollowers = variant === "followers";
  const canFollow = isFollowers && onFollow != undefined;

  const resolvedTitle =
    title ??
    (!isFollowers
      ? t("library.states.hidden.privateTitle")
      : username
        ? t("library.states.hidden.followersTitle", { username })
        : t("library.states.hidden.followersTitleGeneric"));
  const resolvedDescription =
    description ??
    (!isFollowers
      ? t("library.states.hidden.privateDescription")
      : username
        ? t("library.states.hidden.followersDescription", { username })
        : t("library.states.hidden.followersDescriptionGeneric"));

  return (
    <div
      className={cn(LIBRARY_STATE_FRAME_CLASS, className)}
      data-slot="library-hidden-library-state"
      data-variant={variant}
    >
      <span className="flex size-14 items-center justify-center rounded-full text-nav-muted">
        <IconLock size={24} aria-hidden />
      </span>
      <p className={LIBRARY_STATE_TITLE_CLASS}>{resolvedTitle}</p>
      <p className={LIBRARY_STATE_BODY_CLASS}>{resolvedDescription}</p>
      {canFollow ? (
        <button
          type="button"
          onClick={onFollow}
          disabled={following}
          className={LIBRARY_STATE_PRIMARY_BUTTON_CLASS}
        >
          {following ? (
            <IconCheck size={16} aria-hidden />
          ) : (
            <IconPlus size={16} aria-hidden />
          )}
          {following
            ? t("library.states.hidden.following")
            : t("library.states.hidden.follow")}
        </button>
      ) : null}
    </div>
  );
}
