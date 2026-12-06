import { useEffect, useState } from "react";
import { Tooltip } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import {
  IconChevronLeft,
  IconChevronRight,
  IconLayoutSidebar,
} from "@tabler/icons-react";
import {
  readLibraryEntryNavContext,
  type LibraryEntryNavMatch,
} from "#@/components/library/state/libraryEntryNavigation";
import { cn, useRouter } from "#@/util";
import { EntryIconButton } from "../primitives";

export interface CollectionEntryNavBarProps {
  userId: string;
  collectionEntryId: string;
  /** Owner username for the visitor back label. */
  ownerName?: string;
  isOwner: boolean;
  /** Overrides the destination of the back link (web history back). */
  onGoBack?: () => void;
  /** Renders the rail toggle when the library sidebar is collapsed. */
  showSidebarToggle?: boolean;
  onOpenSidebar?: () => void;
  className?: string;
}

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable
  );
}

/**
 * W7′/W8′ entry nav: back link, listing position ("12 de 248") and the
 * previous/next game buttons, plus the J/K/Esc keyboard shortcuts. The position
 * and buttons only render when the listing saved a navigation context.
 */
export function CollectionEntryNavBar({
  userId,
  collectionEntryId,
  ownerName,
  isOwner,
  onGoBack,
  showSidebarToggle = false,
  onOpenSidebar,
  className,
}: CollectionEntryNavBarProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const [nav, setNav] = useState<LibraryEntryNavMatch | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sessionStorage is only readable after mount (SSR-safe)
    setNav(readLibraryEntryNavContext(userId, collectionEntryId));
  }, [userId, collectionEntryId]);

  const defaultBackLabel = isOwner
    ? t("library.entryPage.allGames")
    : t("library.entryPage.ownerLibrary", { username: ownerName ?? "" });
  const backLabel = nav?.context.backLabel ?? defaultBackLabel;
  const backHref = nav?.context.backHref ?? `/library/${userId}`;

  const index = nav?.index ?? -1;
  const entryIds = nav?.context.entryIds ?? [];
  const totalCount = nav?.context.totalCount ?? 0;
  const hasPosition = nav != null && index >= 0 && totalCount > 0;
  const canGoPrev = hasPosition && index > 0;
  const canGoNext = hasPosition && index < entryIds.length - 1;
  const prevId = canGoPrev ? entryIds[index - 1] : undefined;
  const nextId = canGoNext ? entryIds[index + 1] : undefined;

  const goBack = () => {
    if (onGoBack) {
      onGoBack();
      return;
    }
    void router.push(backHref);
  };
  const goPrev = () => {
    if (!prevId) return;
    void router.push(`/library/${userId}/collection/entry/${prevId}`);
  };
  const goNext = () => {
    if (!nextId) return;
    void router.push(`/library/${userId}/collection/entry/${nextId}`);
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        isTypingTarget(event.target)
      ) {
        return;
      }
      // A modal (Mantine role=dialog) or an open menu owns the keyboard.
      if (document.querySelector('[role="dialog"], [role="menu"]')) return;

      if (event.key === "Escape") {
        event.preventDefault();
        goBack();
        return;
      }
      if (event.key === "j" || event.key === "J") {
        if (!nextId) return;
        event.preventDefault();
        goNext();
        return;
      }
      if (event.key === "k" || event.key === "K") {
        if (!prevId) return;
        event.preventDefault();
        goPrev();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the handlers only depend on the resolved ids
  }, [backHref, nextId, onGoBack, prevId, userId]);

  return (
    <nav
      className={cn("flex w-full items-center gap-2 overflow-clip", className)}
      aria-label={t("library.entryPage.backTooltip")}
      data-slot="collection-entry-nav-bar"
    >
      {showSidebarToggle && onOpenSidebar ? (
        <EntryIconButton
          icon={<IconLayoutSidebar size={16} aria-hidden />}
          label={t("library.rail.expand")}
          tooltip={t("library.rail.expand")}
          onClick={onOpenSidebar}
          data-slot="collection-entry-sidebar-toggle"
        />
      ) : null}

      <Tooltip label={t("library.entryPage.backTooltip")}>
        <button
          type="button"
          onClick={goBack}
          className="inline-flex shrink-0 items-center gap-1 rounded-[8px] py-2 pl-1.5 pr-2.5 text-[14px] font-medium text-nav-text transition-colors hover:bg-nav-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
          data-slot="collection-entry-back"
        >
          <IconChevronLeft size={18} aria-hidden />
          <span className="max-w-[220px] truncate">{backLabel}</span>
        </button>
      </Tooltip>

      <span className="min-w-px flex-1" aria-hidden />

      {hasPosition ? (
        <>
          <p className="shrink-0 whitespace-nowrap text-[13px] font-medium tabular-nums text-nav-muted">
            {t("library.entryPage.position", {
              current: index + 1,
              total: totalCount,
            })}
          </p>
          <EntryIconButton
            icon={<IconChevronLeft size={16} aria-hidden />}
            label={t("library.entryPage.prevGame")}
            tooltip={t("library.entryPage.prevGame")}
            disabled={!canGoPrev}
            onClick={goPrev}
            data-slot="collection-entry-prev"
          />
          <EntryIconButton
            icon={<IconChevronRight size={16} aria-hidden />}
            label={t("library.entryPage.nextGame")}
            tooltip={t("library.entryPage.nextGame")}
            disabled={!canGoNext}
            onClick={goNext}
            data-slot="collection-entry-next"
          />
        </>
      ) : null}
    </nav>
  );
}
