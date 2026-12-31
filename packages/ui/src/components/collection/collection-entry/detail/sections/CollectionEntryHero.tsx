import { useMemo, type ReactNode } from "react";
import { Menu } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import type {
  CollectionEntry,
  Game,
  ProfileResponseDto,
} from "@repo/wrapper/server";
import {
  IconBookmark,
  IconCheck,
  IconChevronDown,
  IconChevronLeft,
  IconDots,
  IconExternalLink,
  IconLink,
  IconPhoto,
  IconPlus,
  IconSend,
  IconStar,
  IconStarFilled,
  IconTrash,
} from "@tabler/icons-react";
import {
  GAME_COVER_PLACEHOLDER,
  useGameCoverImage,
} from "#@/components/game/hooks/useGameCoverImage";
import {
  getSizedImageUrl,
  ImageSize,
} from "#@/components/game/util/getSizedImageUrl";
import { LibraryStatusDot } from "#@/components/library/primitives/LibraryStatusDot";
import { LibraryStatusPill } from "#@/components/library/primitives/LibraryStatusPill";
import {
  LIBRARY_ENTRY_STATUSES,
  type LibraryEntryStatus,
} from "#@/components/library/state";
import {
  LIBRARY_MENU_DIVIDER_CLASS,
  LIBRARY_MENU_DROPDOWN_CLASS,
  LIBRARY_MENU_ITEM_ACTIVE_CLASS,
  LIBRARY_MENU_ITEM_CLASS,
} from "#@/components/library/desktop/menuStyles";
import {
  getLibraryGameDeveloper,
  getLibraryGameGenre,
  getLibraryGameYear,
} from "#@/components/library/util/formatLibraryEntry";
import { cn, Link, useRouter } from "#@/util";
import { EntryIconButton, EntryStatusSelect } from "../primitives";

export interface CollectionEntryHeroProps {
  entry: CollectionEntry;
  game: Game | undefined | null;
  ownerProfile: ProfileResponseDto | undefined | null;
  isOwner: boolean;
  /** The viewer's own entry for the same game, when it exists. */
  ownEntry: CollectionEntry | null | undefined;
  isSignedIn: boolean;
  isMobile: boolean;
  onStatusChange: (status: LibraryEntryStatus) => void;
  onToggleFavorite: () => void;
  onOwnStatusChange: (status: LibraryEntryStatus) => void;
  onOpenAddOwn: () => void;
  onCopyLink: () => void;
  /** Opens the share card. Owner only: the card shows the viewer's own data. */
  onShare: () => void;
  onChangeCover: () => void;
  onRequestRemove: () => void;
  /**
   * In-page back link, shown only when both are set. The mobile layout on the
   * web passes them; the Capacitor app relies on its native header back button.
   */
  onGoBack?: () => void;
  backLabel?: string;
  isPending?: boolean;
  /** Backdrop screenshot size; falls back to the cover. */
  backdropImageSize?: ImageSize;
}

interface OwnStatusMenuProps {
  status: LibraryEntryStatus;
  onChange: (status: LibraryEntryStatus) => void;
  size: "desktop" | "mobile";
  fullWidth?: boolean;
}

/**
 * W8′/M9′ "Na sua biblioteca:" selector: the visitor's own status, edited in
 * place without leaving the owner's entry page.
 */
function OwnStatusMenu({
  status,
  onChange,
  size,
  fullWidth,
}: OwnStatusMenuProps) {
  const { t } = useTranslation();
  const mobile = size === "mobile";

  return (
    <div
      className={cn("min-w-0", fullWidth ? "w-full" : "w-fit")}
      data-slot="entry-own-status"
    >
      <Menu
        position="bottom-start"
        width={220}
        withinPortal
        shadow="xl"
        zIndex={30000}
        classNames={{ dropdown: LIBRARY_MENU_DROPDOWN_CLASS }}
      >
        <Menu.Target>
          <button
            type="button"
            aria-label={`${t("library.entryPage.inYourLibrary")} ${t(`library.status.${status}`)}`}
            aria-haspopup="menu"
            className={cn(
              "inline-flex min-w-0 items-center gap-2 border border-nav-border bg-nav-raised text-[14px] transition-colors hover:bg-nav-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus",
              mobile
                ? "h-11 rounded-[10px] pl-3.5 pr-3 text-[15px] leading-none"
                : "h-9 rounded-[8px] pl-3 pr-2.5 leading-none",
              fullWidth && "flex w-full",
            )}
          >
            <IconBookmark
              size={16}
              className="shrink-0 text-nav-muted"
              aria-hidden
            />
            <span className="shrink-0 text-nav-muted">
              {t("library.entryPage.inYourLibrary")}
            </span>
            <span className="min-w-0 truncate font-medium text-nav-text">
              {t(`library.status.${status}`)}
            </span>
            {mobile ? <span className="flex-1" aria-hidden /> : null}
            <IconChevronDown
              size={14}
              className="shrink-0 text-nav-muted"
              aria-hidden
            />
          </button>
        </Menu.Target>
        <Menu.Dropdown data-slot="entry-own-status-menu">
          {LIBRARY_ENTRY_STATUSES.map((candidate) => {
            const selected = candidate === status;
            return (
              <Menu.Item
                key={candidate}
                onClick={() => onChange(candidate)}
                leftSection={<LibraryStatusDot status={candidate} size={8} />}
                rightSection={
                  selected ? (
                    <IconCheck size={16} className="text-brand" aria-hidden />
                  ) : undefined
                }
                className={cn(
                  LIBRARY_MENU_ITEM_CLASS,
                  selected && LIBRARY_MENU_ITEM_ACTIVE_CLASS,
                )}
                data-selected={selected || undefined}
              >
                {t(`library.status.${candidate}`)}
              </Menu.Item>
            );
          })}
        </Menu.Dropdown>
      </Menu>
    </div>
  );
}

function OwnerMoreMenu({
  isPending,
  onChangeCover,
  onRequestRemove,
  onViewCatalog,
  trigger,
}: {
  isPending?: boolean;
  onChangeCover: () => void;
  onRequestRemove: () => void;
  onViewCatalog: () => void;
  trigger: ReactNode;
}) {
  const { t } = useTranslation();

  return (
    <Menu
      position="bottom-end"
      withinPortal
      shadow="xl"
      zIndex={30000}
      classNames={{ dropdown: LIBRARY_MENU_DROPDOWN_CLASS }}
    >
      <Menu.Target>{trigger}</Menu.Target>
      <Menu.Dropdown data-slot="entry-owner-menu">
        <Menu.Item
          leftSection={<IconPhoto size={16} aria-hidden />}
          onClick={onChangeCover}
          className={LIBRARY_MENU_ITEM_CLASS}
        >
          {t("library.actions.changeCover")}
        </Menu.Item>
        <Menu.Item
          leftSection={<IconExternalLink size={16} aria-hidden />}
          onClick={onViewCatalog}
          className={LIBRARY_MENU_ITEM_CLASS}
        >
          {t("library.entryPage.viewInCatalog")}
        </Menu.Item>
        <Menu.Divider className={LIBRARY_MENU_DIVIDER_CLASS} />
        <Menu.Item
          leftSection={<IconTrash size={16} aria-hidden />}
          onClick={onRequestRemove}
          disabled={isPending}
          className={cn(LIBRARY_MENU_ITEM_CLASS, "text-status-danger-text")}
        >
          {t("library.entryPage.record.remove")}
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
}

function VisitorMoreMenu({
  ownerName,
  onViewCatalog,
  onViewOwnerLibrary,
  trigger,
}: {
  ownerName: string;
  onViewCatalog: () => void;
  onViewOwnerLibrary: () => void;
  trigger: ReactNode;
}) {
  const { t } = useTranslation();

  return (
    <Menu
      position="bottom-end"
      withinPortal
      shadow="xl"
      zIndex={30000}
      classNames={{ dropdown: LIBRARY_MENU_DROPDOWN_CLASS }}
    >
      <Menu.Target>{trigger}</Menu.Target>
      <Menu.Dropdown data-slot="entry-visitor-menu">
        <Menu.Item
          leftSection={<IconExternalLink size={16} aria-hidden />}
          onClick={onViewCatalog}
          className={LIBRARY_MENU_ITEM_CLASS}
        >
          {t("library.entryPage.viewInCatalog")}
        </Menu.Item>
        <Menu.Item
          leftSection={<IconBookmark size={16} aria-hidden />}
          onClick={onViewOwnerLibrary}
          className={LIBRARY_MENU_ITEM_CLASS}
        >
          {t("library.rail.titleVisitor", { username: ownerName })}
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
}

/**
 * W7′/W8′ desktop and M8′/M9′ mobile hero of a library entry: backdrop artwork
 * with a theme scrim, cover, title/meta, owner identity for visitors and the
 * status/favorite/link/more actions. Every surface uses theme tokens so the
 * scrim keeps `text-nav-text` readable on both GameNode (dark) and Ruins (light).
 */
export function CollectionEntryHero({
  entry,
  game,
  ownerProfile,
  isOwner,
  ownEntry,
  isSignedIn,
  isMobile,
  onStatusChange,
  onToggleFavorite,
  onOwnStatusChange,
  onOpenAddOwn,
  onCopyLink,
  onShare,
  onChangeCover,
  onRequestRemove,
  onGoBack,
  backLabel,
  isPending = false,
  backdropImageSize = ImageSize.SCREENSHOT_HUGE,
}: CollectionEntryHeroProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const { src: coverSrc, onError: onCoverError } = useGameCoverImage(
    game,
    ImageSize.COVER_BIG_2X,
  );

  const backdropSrc = useMemo(() => {
    const screenshot = game?.screenshots?.[0];
    const sized = getSizedImageUrl(screenshot?.url, backdropImageSize);
    return sized ?? coverSrc;
  }, [backdropImageSize, coverSrc, game?.screenshots]);

  const ownerName = ownerProfile?.username ?? "";
  const initial = ownerName.charAt(0).toUpperCase() || "?";
  const year = getLibraryGameYear(game);
  const developer = getLibraryGameDeveloper(game);
  const genre = getLibraryGameGenre(game);
  const meta = [year, developer, genre].filter(Boolean).join(" · ");
  const mobileMeta = [year, developer].filter(Boolean).join(" · ");
  const status = entry.status as LibraryEntryStatus;
  const ownStatus = ownEntry?.status as LibraryEntryStatus | undefined;

  const viewCatalog = () => {
    void router.push(`/game/${entry.gameId}`);
  };
  const viewOwnerLibrary = () => {
    void router.push(`/library/${entry.libraryUserId}`);
  };

  const favoriteLabel = entry.isFavorite
    ? t("library.actions.removeFromFavorites")
    : t("library.actions.addToFavorites");
  const copyLinkLabel = t("library.entryPage.copyLink");
  const moreLabel = t("library.entryPage.moreActions");
  const shareLabel = t("game.tooltips.share");

  const identity = !isOwner ? (
    <div className="flex min-w-0 items-center gap-2 overflow-clip">
      <span
        aria-hidden
        className={cn(
          "flex shrink-0 items-center justify-center rounded-full border border-nav-border bg-nav-raised font-semibold text-nav-text",
          isMobile ? "size-[18px] text-[10px]" : "size-[22px] text-[11px]",
        )}
      >
        {initial}
      </span>
      <Link
        href={`/profile/${entry.libraryUserId}`}
        className={cn(
          "min-w-0 truncate font-medium text-nav-text transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus",
          isMobile ? "text-[12px]" : "text-[13px]",
        )}
      >
        {ownerName}
      </Link>
      <LibraryStatusPill status={status} />
    </div>
  ) : null;

  const ownerActions = isOwner ? (
    isMobile ? (
      <div className="relative z-10 flex w-full items-center gap-2">
        <div className="min-w-0 flex-1">
          <EntryStatusSelect
            value={status}
            onChange={onStatusChange}
            disabled={isPending}
            size="mobile"
            fullWidth
          />
        </div>
        <EntryIconButton
          icon={
            entry.isFavorite ? (
              <IconStarFilled size={16} aria-hidden />
            ) : (
              <IconStar size={16} aria-hidden />
            )
          }
          label={favoriteLabel}
          tooltip={favoriteLabel}
          active={entry.isFavorite}
          disabled={isPending}
          onClick={onToggleFavorite}
          size="mobile"
          data-slot="entry-hero-favorite"
        />
        <EntryIconButton
          icon={<IconSend size={16} aria-hidden />}
          label={shareLabel}
          tooltip={shareLabel}
          onClick={onShare}
          size="mobile"
          data-slot="entry-hero-share"
        />
      </div>
    ) : (
      <div className="flex flex-wrap items-center gap-2 pt-2">
        <EntryStatusSelect
          value={status}
          onChange={onStatusChange}
          disabled={isPending}
        />
        <EntryIconButton
          icon={
            entry.isFavorite ? (
              <IconStarFilled size={16} aria-hidden />
            ) : (
              <IconStar size={16} aria-hidden />
            )
          }
          label={favoriteLabel}
          tooltip={favoriteLabel}
          active={entry.isFavorite}
          disabled={isPending}
          onClick={onToggleFavorite}
          data-slot="entry-hero-favorite"
        />
        <EntryIconButton
          icon={<IconSend size={16} aria-hidden />}
          label={shareLabel}
          tooltip={shareLabel}
          onClick={onShare}
          data-slot="entry-hero-share"
        />
        <EntryIconButton
          icon={<IconLink size={16} aria-hidden />}
          label={copyLinkLabel}
          tooltip={copyLinkLabel}
          onClick={onCopyLink}
          data-slot="entry-hero-copy-link"
        />
        <OwnerMoreMenu
          isPending={isPending}
          onChangeCover={onChangeCover}
          onRequestRemove={onRequestRemove}
          onViewCatalog={viewCatalog}
          trigger={
            <EntryIconButton
              icon={<IconDots size={16} aria-hidden />}
              label={moreLabel}
              data-slot="entry-hero-more"
            />
          }
        />
      </div>
    )
  ) : (
    <div
      className={cn(
        "relative z-10 flex w-full flex-wrap items-center gap-2",
        isMobile ? "items-stretch" : "pt-1",
      )}
    >
      {ownEntry != null && ownStatus != null && isSignedIn ? (
        <OwnStatusMenu
          status={ownStatus}
          onChange={onOwnStatusChange}
          size={isMobile ? "mobile" : "desktop"}
          fullWidth={isMobile}
        />
      ) : (
        <button
          type="button"
          onClick={onOpenAddOwn}
          className={cn(
            "inline-flex min-w-0 items-center justify-center gap-2 rounded-[8px] border border-nav-border bg-nav-raised font-medium text-nav-text transition-colors hover:bg-nav-canvas focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus",
            isMobile
              ? "h-11 w-full rounded-[10px] px-3.5 text-[15px] leading-none"
              : "h-9 px-3 text-[14px] leading-none",
          )}
          data-slot="entry-hero-add-own"
        >
          <IconPlus size={16} aria-hidden />
          {t("library.entryPage.addToLibrary")}
        </button>
      )}
      {!isMobile ? (
        <>
          <EntryIconButton
            icon={<IconLink size={16} aria-hidden />}
            label={copyLinkLabel}
            tooltip={copyLinkLabel}
            onClick={onCopyLink}
            data-slot="entry-hero-copy-link"
          />
          <VisitorMoreMenu
            ownerName={ownerName}
            onViewCatalog={viewCatalog}
            onViewOwnerLibrary={viewOwnerLibrary}
            trigger={
              <EntryIconButton
                icon={<IconDots size={16} aria-hidden />}
                label={moreLabel}
                data-slot="entry-hero-more"
              />
            }
          />
        </>
      ) : null}
    </div>
  );

  const moreButtonClass =
    "inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-nav-border bg-nav-surface/80 text-nav-text transition-colors hover:bg-nav-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus";

  if (isMobile) {
    return (
      <section
        className="relative flex w-full flex-col gap-4 overflow-hidden px-4 pb-4 pt-3"
        data-slot="collection-entry-hero"
        data-variant="mobile"
      >
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute inset-0 bg-nav-canvas" />
          {backdropSrc ? (
            <div className="absolute inset-0 overflow-hidden opacity-50">
              <img
                src={backdropSrc}
                alt=""
                loading="lazy"
                decoding="async"
                className="size-full object-cover"
              />
            </div>
          ) : null}
          <div className="absolute inset-0 bg-gradient-to-b from-nav-canvas/25 to-nav-canvas" />
        </div>

        <div className="relative z-10 flex items-center justify-between gap-2 pb-2">
          {onGoBack && backLabel ? (
            <button
              type="button"
              onClick={onGoBack}
              className="inline-flex min-w-0 items-center gap-1 rounded-[8px] py-1.5 pl-1 pr-2 text-[14px] font-medium text-nav-text transition-colors hover:bg-nav-surface/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
              data-slot="entry-hero-back"
            >
              <IconChevronLeft size={18} aria-hidden />
              <span className="max-w-[200px] truncate">{backLabel}</span>
            </button>
          ) : null}
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onCopyLink}
              aria-label={copyLinkLabel}
              className={moreButtonClass}
              data-slot="entry-hero-copy-link"
            >
              <IconLink size={18} aria-hidden />
            </button>
            {isOwner ? (
              <OwnerMoreMenu
                isPending={isPending}
                onChangeCover={onChangeCover}
                onRequestRemove={onRequestRemove}
                onViewCatalog={viewCatalog}
                trigger={
                  <button
                    type="button"
                    aria-label={moreLabel}
                    className={moreButtonClass}
                    data-slot="entry-hero-more"
                  >
                    <IconDots size={18} aria-hidden />
                  </button>
                }
              />
            ) : (
              <VisitorMoreMenu
                ownerName={ownerName}
                onViewCatalog={viewCatalog}
                onViewOwnerLibrary={viewOwnerLibrary}
                trigger={
                  <button
                    type="button"
                    aria-label={moreLabel}
                    className={moreButtonClass}
                    data-slot="entry-hero-more"
                  >
                    <IconDots size={18} aria-hidden />
                  </button>
                }
              />
            )}
          </div>
        </div>

        <div className="relative z-10 flex items-end gap-3.5">
          <span className="h-[123px] w-[92px] shrink-0 overflow-hidden rounded-[8px] border border-nav-border bg-nav-raised">
            <img
              src={coverSrc ?? GAME_COVER_PLACEHOLDER}
              alt={t("library.cover.coverAlt", { title: game?.name ?? "" })}
              loading="lazy"
              decoding="async"
              onError={onCoverError}
              className="size-full object-cover"
            />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <h1 className="line-clamp-2 text-[24px] font-semibold leading-tight text-nav-text">
              {game?.name ?? ""}
            </h1>
            {mobileMeta ? (
              <p className="truncate text-[13px] text-nav-muted">
                {mobileMeta}
              </p>
            ) : null}
            {identity}
          </div>
        </div>

        {ownerActions}
      </section>
    );
  }

  return (
    <section
      className="relative flex w-full items-end gap-6 overflow-hidden rounded-[16px] border border-nav-border bg-nav-surface p-6"
      data-slot="collection-entry-hero"
      data-variant="desktop"
    >
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-nav-surface" />
        {backdropSrc ? (
          <div className="absolute inset-0 overflow-hidden opacity-45">
            <img
              src={backdropSrc}
              alt=""
              loading="lazy"
              decoding="async"
              className="size-full object-cover"
            />
          </div>
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-r from-nav-surface/95 via-nav-surface/75 to-nav-surface/35" />
      </div>

      <span className="relative z-10 h-[200px] w-[150px] shrink-0 overflow-hidden rounded-[8px] border border-nav-border bg-nav-raised">
        <img
          src={coverSrc ?? GAME_COVER_PLACEHOLDER}
          alt={t("library.cover.coverAlt", { title: game?.name ?? "" })}
          loading="lazy"
          decoding="async"
          onError={onCoverError}
          className="size-full object-cover"
        />
      </span>

      <div className="relative z-10 flex min-w-0 flex-1 flex-col gap-3">
        <h1 className="truncate text-[34px] font-semibold leading-tight text-nav-text">
          {game?.name ?? ""}
        </h1>
        <div className="flex flex-wrap items-center gap-3">
          {meta ? <p className="text-[14px] text-nav-muted">{meta}</p> : null}
          <Link
            href={`/game/${entry.gameId}`}
            className="inline-flex items-center gap-1 text-[13px] font-medium text-brand-4 transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
          >
            {t("library.entryPage.viewInCatalog")}
            <IconExternalLink size={14} aria-hidden />
          </Link>
        </div>
        {identity}
        {ownerActions}
      </div>
    </section>
  );
}
