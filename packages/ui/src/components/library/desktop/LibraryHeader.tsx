import { useMutation, useQueryClient } from "@tanstack/react-query";
import { notifications } from "@mantine/notifications";
import {
  IconDice5,
  IconDownload,
  IconLink,
  IconPlus,
} from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import { FollowService } from "@repo/wrapper/server";
import { cn, createErrorNotification, Link } from "#@/util";
import { useOpenGameSearch } from "#@/context";
import { useState } from "react";
import { useLibrary } from "#@/components/library/context/LibraryContext";
import { useLibraryViews } from "#@/components/library/hooks/useLibraryViews";
import { useUserProfile } from "#@/components/profile/hooks/useUserProfile";
import { useFollowStatus } from "#@/components/follow/hooks/useFollowStatus";
import { invalidateFollowedUserQueries } from "#@/components/follow/hooks/useUserFollow";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { TitleLibraryIcon } from "#@/components/general/icons/title/TitleLibraryIcon";
import { HeadingIcon } from "#@/components/general/HeadingIcon";
import { useRedirectToAuth } from "#@/components/auth/hooks/useRedirectToAuth";
import { getLibraryStatusLabelKey } from "#@/components/library/primitives/types";
import { countActiveLibraryFilters } from "#@/components/library/state/libraryQuery";
import { WhatToPlayModal } from "#@/components/what-to-play/WhatToPlayModal";
import { LibraryStatusSpectrum } from "./LibraryStatusSpectrum";

const SECONDARY_BUTTON_CLASS =
  "inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-sm border border-nav-border bg-nav-raised px-4 text-sm font-medium text-nav-text transition-colors hover:bg-nav-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:cursor-not-allowed disabled:opacity-60";

const PICKER_BUTTON_CLASS =
  "inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-sm border border-solid border-brand bg-transparent px-4 text-sm font-semibold text-brand transition-colors hover:bg-brand-tint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:cursor-not-allowed disabled:opacity-60";

const PRIMARY_BUTTON_CLASS =
  "inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-sm bg-brand px-4 text-sm font-semibold text-brand-filled-text transition-colors hover:bg-brand-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:cursor-not-allowed disabled:opacity-60";

export interface LibraryHeaderProps {
  className?: string;
}

/**
 * W1/W5 header: the active view title, "<total> games · <hours> h logged"
 * (owner) or "<total> games · <n> in common with you" (visitor, with avatar),
 * and the import/add or share/follow actions.
 */
export function LibraryHeader({ className }: LibraryHeaderProps) {
  const { t, i18n } = useTranslation();
  const { ownerId, isOwner, viewerId, query, librarySummary } = useLibrary();
  const profileQuery = useUserProfile(ownerId);
  const viewsQuery = useLibraryViews();
  const openGameSearch = useOpenGameSearch();
  const redirectToAuth = useRedirectToAuth();
  const queryClient = useQueryClient();
  const followStatus = useFollowStatus(viewerId, ownerId);
  const isFollowing = followStatus.data?.isFollowing ?? false;
  const language = i18n.resolvedLanguage || i18n.language || "en";
  const [pickerOpen, setPickerOpen] = useState(false);

  const followMutation = useMutation({
    mutationFn: async (follow: boolean) => {
      if (follow) {
        await FollowService.followControllerRegisterFollowV1({
          followedUserId: ownerId,
        });
        return;
      }
      await FollowService.followControllerRemoveFollowV1({
        followedUserId: ownerId,
      });
    },
    onError: createErrorNotification,
    onSuccess: () => {
      void invalidateFollowedUserQueries(queryClient, ownerId);
      void queryClient.invalidateQueries({ queryKey: ["follow"] });
    },
    onSettled: () => {
      followStatus.invalidate();
    },
  });

  const activeView =
    isOwner && query.view != null
      ? viewsQuery.data?.find((view) => view.id === query.view)
      : undefined;
  const ownerTitle =
    activeView?.name ??
    (query.scope === "favorites"
      ? t("library.rail.favorites")
      : query.status.length === 1
        ? t(getLibraryStatusLabelKey(query.status[0]))
        : t("library.rail.allGames"));

  const number = new Intl.NumberFormat(language, {
    maximumFractionDigits: 0,
  });
  const total = librarySummary?.total;
  const hours = Math.round((librarySummary?.totalPlaytime ?? 0) / 3600);
  const common = librarySummary?.inCommon;
  // The empty-library state below already offers import/search; repeating
  // them (and a "0 games" line) up here only doubles the calls to action.
  const isEmptyOwnerLibrary =
    isOwner &&
    total === 0 &&
    query.search.trim().length === 0 &&
    countActiveLibraryFilters(query) === 0;

  const share = async () => {
    try {
      if (!navigator.clipboard) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(window.location.href);
      notifications.show({ message: t("library.notifications.linkCopied") });
    } catch (error) {
      createErrorNotification(error as Error);
    }
  };

  const visitorTitle = t("library.header.visitorTitle", {
    username: profileQuery.data?.username ?? "…",
  });

  return (
    <div
      className={cn("flex w-full flex-wrap items-center gap-3", className)}
      data-slot="library-header"
    >
      {!isOwner ? (
        <UserAvatar
          userId={ownerId}
          size={48}
          aria-label={t("library.header.avatarAlt", {
            username: profileQuery.data?.username ?? "",
          })}
          className="shrink-0"
        />
      ) : null}

      <div className="flex min-w-[180px] flex-1 flex-col gap-1.5">
        <div className="flex min-w-0 items-center gap-2.5">
          {isOwner ? <HeadingIcon icon={TitleLibraryIcon} size={28} /> : null}
          <h1 className="truncate text-2xl font-semibold text-nav-text">
            {isOwner ? ownerTitle : visitorTitle}
          </h1>
        </div>
        {isEmptyOwnerLibrary ? null : (
          <p className="truncate text-sm text-nav-muted">
            {isOwner
              ? total != undefined
                ? t("library.header.gamesAndPlaytime", {
                    count: total,
                    hours: number.format(hours),
                  })
                : ""
              : total != undefined
                ? common != null
                  ? t("library.header.gamesAndCommon", {
                      count: total,
                      common: number.format(common),
                    })
                  : t("library.header.gamesCount", { count: total })
                : ""}
          </p>
        )}
        <LibraryStatusSpectrum className="mt-1 max-w-[22rem]" />
      </div>

      {isEmptyOwnerLibrary ? null : isOwner ? (
        <>
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className={PICKER_BUTTON_CLASS}
          >
            <IconDice5 size={16} aria-hidden />
            {t("whatToPlay.libraryButton")}
          </button>
          <Link href="/importer" className={SECONDARY_BUTTON_CLASS}>
            <IconDownload size={16} aria-hidden />
            {t("library.header.importGames")}
          </Link>
          {openGameSearch ? (
            <button
              type="button"
              onClick={openGameSearch}
              className={PRIMARY_BUTTON_CLASS}
            >
              <IconPlus size={16} aria-hidden />
              {t("library.header.addGame")}
            </button>
          ) : (
            <Link href="/search" className={PRIMARY_BUTTON_CLASS}>
              <IconPlus size={16} aria-hidden />
              {t("library.header.addGame")}
            </Link>
          )}
        </>
      ) : (
        <>
          <button
            type="button"
            onClick={share}
            className={SECONDARY_BUTTON_CLASS}
          >
            <IconLink size={16} aria-hidden />
            {t("library.header.share")}
          </button>
          <button
            type="button"
            disabled={followMutation.isPending}
            onClick={() => {
              if (!viewerId) {
                void redirectToAuth();
                return;
              }
              followMutation.mutate(!isFollowing);
            }}
            className={cn(
              isFollowing ? SECONDARY_BUTTON_CLASS : PRIMARY_BUTTON_CLASS,
            )}
            aria-pressed={isFollowing}
          >
            <IconPlus size={16} aria-hidden />
            {isFollowing
              ? t("library.header.following")
              : t("library.header.follow")}
          </button>
        </>
      )}
      <WhatToPlayModal
        opened={pickerOpen}
        onClose={() => setPickerOpen(false)}
        initial={{ step: "filters" }}
      />
    </div>
  );
}
