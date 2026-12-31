import {
  CollectionEntryVisibilityMenu,
  CollectionEntryVisibilitySubmenu,
  GameInfoQuickAddMenu,
  PreferredPlatformsViewModal,
  toLibraryVisibilityLevel,
  useOnMobile,
  useUpdateFavoriteStatusMutation,
} from "#@/components";
import { getLocalizedCollectionEntryStatusName } from "#@/components/collection/collection-entry/util/getCollectionEntryStatusName";
import { CollectionEntryEditModal } from "#@/components/collection/collection-entry/form/modal/CollectionEntryEditModal.tsx";
import { CollectionEntryRemoveModal } from "#@/components/collection/collection-entry/form/modal/CollectionEntryRemoveModal";
import { useOwnCollectionEntryForGameId } from "#@/components/collection/collection-entry/hooks/useOwnCollectionEntryForGameId";
import { GameCoverPickerModal } from "#@/components/game/info/GameCoverPickerModal";
import { GameShareModal } from "#@/components/game/share/GameShareModal";
import { buildPresenterComponent } from "#@/context";
import { cn } from "#@/util";
import {
  ActionIcon,
  Button,
  Group,
  Menu,
  Stack,
  StackProps,
  Tooltip,
} from "@mantine/core";
import { ReactNode } from "react";
import { useDisclosure } from "@mantine/hooks";
import { useTranslation } from "@repo/locales";
import { CollectionEntry, Game } from "@repo/wrapper/server";
import {
  IconChevronDown,
  IconDots,
  IconHeart,
  IconHeartFilled,
  IconPhotoEdit,
  IconShare,
  IconTrash,
} from "@tabler/icons-react";

/** Controls are 36px on a pointer device, but need a larger touch target. */
const DESKTOP_ACTION_SIZE = 36;
const MOBILE_ACTION_SIZE = 40;
const HERO_ACTION_SIZE = 44;
const ACTIONS_MAX_WIDTH = 320;

/** Dot colour of the library status line, per entry status. */
const STATUS_DOT_CLASSES: Record<CollectionEntry.status, string> = {
  [CollectionEntry.status.PLAYING]: "bg-status-success-text",
  [CollectionEntry.status.FINISHED]: "bg-brand",
  [CollectionEntry.status.DROPPED]: "bg-status-danger-text",
  [CollectionEntry.status.PLANNED]: "bg-dimmed-2",
  [CollectionEntry.status.ONGOING]: "bg-status-warning-text",
};

export interface GameInfoActionsProps {
  wrapperProps?: StackProps;
  game: Game | undefined;
  /**
   * `hero` lays the actions out as the game page hero row (primary split
   * button, secondary icon actions and library status); `compact` keeps the
   * stacked block used by the Xbox screen.
   * @default "compact"
   */
  variant?: "compact" | "hero";
}

/**
 * Component that handles the library-related actions for a game.
 * The game add report is handled here.
 *
 * Shared by web and mobile. Sharing is open to everyone (signed out, not in the
 * library, no review): the platform-specific pieces (native share sheet, saving
 * the image) come from the `shareFile`/`saveFile` hook registry.
 * @constructor
 */
const DEFAULT_GameInfoActions = ({
  game,
  wrapperProps,
  variant = "compact",
}: GameInfoActionsProps) => {
  const { t } = useTranslation();
  const onMobile = useOnMobile();
  const [addUpdateModalOpened, addUpdateModalUtils] = useDisclosure();
  const [removeModalOpened, removeModalUtils] = useDisclosure();
  const [shareModalOpened, shareModalUtils] = useDisclosure();
  const [preferredPlatformsModalOpened, preferredPlatformsModalUtils] =
    useDisclosure();
  const [coverPickerOpened, coverPickerUtils] = useDisclosure();

  const collectionEntryQuery = useOwnCollectionEntryForGameId(game?.id);

  const gameInLibrary =
    !collectionEntryQuery.isError && collectionEntryQuery.data != undefined;

  const gameInFavorites =
    gameInLibrary && collectionEntryQuery.data!.isFavorite;

  const collectionEntryFavoriteMutation = useUpdateFavoriteStatusMutation(
    game?.id,
    gameInFavorites,
  );

  if (game == undefined) {
    return null;
  }

  const actionSize = onMobile ? MOBILE_ACTION_SIZE : DESKTOP_ACTION_SIZE;

  const visibility =
    toLibraryVisibilityLevel(collectionEntryQuery.data?.visibility) ?? "public";

  const favoriteLabel = !gameInLibrary
    ? t("game.tooltips.addToLibraryFirst")
    : gameInFavorites
      ? t("game.tooltips.removeFavorites")
      : t("game.tooltips.addFavorites");

  const modals = (
    <>
      <CollectionEntryEditModal
        opened={addUpdateModalOpened}
        onClose={addUpdateModalUtils.close}
        gameId={game.id}
      />
      <CollectionEntryRemoveModal
        opened={removeModalOpened}
        onClose={removeModalUtils.close}
        gameId={game.id}
      />
      <PreferredPlatformsViewModal
        opened={preferredPlatformsModalOpened}
        onClose={preferredPlatformsModalUtils.close}
      />
      <GameCoverPickerModal
        opened={coverPickerOpened}
        onClose={coverPickerUtils.close}
        game={game}
      />
      <GameShareModal
        gameId={game.id}
        opened={shareModalOpened}
        onClose={shareModalUtils.close}
      />
    </>
  );

  const primaryLabel = gameInLibrary
    ? t("game.buttons.update")
    : t("game.buttons.addLibrary");

  const toggleFavorite = () => {
    if (!gameInLibrary) return;
    collectionEntryFavoriteMutation.mutate(game.id);
  };

  /**
   * Entry-only actions of the hero have no dedicated button in the design, so
   * they live in the chevron (quick add) menu. Touch devices cannot open the
   * hover submenu, so the visibility levels are flat items there.
   */
  const quickAddDropdownChildren = gameInLibrary ? (
    <>
      <Menu.Divider />
      <CollectionEntryVisibilitySubmenu
        gameId={game.id}
        value={visibility}
        flatten={onMobile}
      />
      <Menu.Item
        color={"red"}
        leftSection={<IconTrash size={16} />}
        onClick={removeModalUtils.open}
      >
        {t("game.tooltips.removeLibrary")}
      </Menu.Item>
    </>
  ) : undefined;

  if (variant === "hero") {
    const entry = collectionEntryQuery.data;
    const statusLabel =
      entry != undefined
        ? getLocalizedCollectionEntryStatusName(entry.status, t)
        : undefined;

    const heroIconButtonClass =
      "flex size-11 shrink-0 items-center justify-center rounded-full border border-solid border-line bg-nav-raised text-foreground transition-colors hover:bg-panel-rail focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60 lg:rounded-lg";

    return (
      <>
        {modals}
        <div
          className={cn(
            "flex w-full min-w-0 flex-col gap-4",
            "lg:flex-row lg:flex-wrap lg:items-center lg:gap-2",
          )}
        >
          {/* Primary action: the split button owns the row on mobile. */}
          <div className="flex w-full gap-px lg:w-auto">
            <Button
              onClick={addUpdateModalUtils.open}
              loading={collectionEntryQuery.isLoading}
              h={{ base: 48, lg: HERO_ACTION_SIZE }}
              radius={"md"}
              className={
                "min-w-0 flex-1 rounded-r-none lg:min-w-[148px] lg:flex-none lg:px-6"
              }
            >
              {primaryLabel}
            </Button>
            <GameInfoQuickAddMenu
              game={game}
              onPreferredPlatformSetupClick={preferredPlatformsModalUtils.open}
              dropdownChildren={quickAddDropdownChildren}
            >
              <ActionIcon
                variant={"filled"}
                aria-label={t("game.tooltips.quickAdd")}
                className={
                  "!h-12 !w-12 shrink-0 rounded-l-none rounded-r-md lg:!h-11 lg:!w-11"
                }
              >
                <IconChevronDown size={20} />
              </ActionIcon>
            </GameInfoQuickAddMenu>
          </div>

          {/* Secondary actions: labelled circles on mobile, icon squares on desktop. */}
          <div
            className={cn(
              "mt-4 flex w-full items-start gap-2 lg:mt-0 lg:w-auto lg:items-center",
              !gameInLibrary && "justify-start",
            )}
          >
            <HeroAction
              label={favoriteLabel}
              caption={t("game.page.actions.favorite")}
              onClick={toggleFavorite}
              disabled={!gameInLibrary}
              icon={
                gameInFavorites ? (
                  <IconHeartFilled size={20} />
                ) : (
                  <IconHeart size={20} />
                )
              }
              className={cn(
                "border-brand bg-brand-tint text-brand hover:bg-brand-tint",
                heroIconButtonClass,
              )}
            />

            <HeroAction
              label={t("game.coverPicker.open")}
              caption={t("game.page.actions.changeCover")}
              onClick={coverPickerUtils.open}
              icon={<IconPhotoEdit size={20} />}
              className={heroIconButtonClass}
            />

            <HeroAction
              label={t("game.tooltips.share")}
              caption={t("game.page.actions.share")}
              onClick={shareModalUtils.open}
              icon={<IconShare size={20} />}
              className={heroIconButtonClass}
            />

            {gameInLibrary && (
              <HeroAction
                label={t("game.tooltips.removeLibrary")}
                caption={t("game.page.actions.remove")}
                onClick={removeModalUtils.open}
                icon={<IconTrash size={20} />}
                className={heroIconButtonClass}
              />
            )}
          </div>

          {entry != undefined && statusLabel != undefined && (
            <div className="flex items-center gap-2 lg:ps-3">
              <span
                aria-hidden
                className={cn(
                  "size-2 shrink-0 rounded-full",
                  STATUS_DOT_CLASSES[entry.status],
                )}
              />
              <span className="text-[13px] leading-[15px] font-medium text-media-muted lg:leading-normal">
                {t("game.page.hero.inLibraryWithStatus", {
                  status: statusLabel,
                })}
              </span>
            </div>
          )}
        </div>
      </>
    );
  }

  return (
    <>
      {modals}

      <Stack gap={"xs"} w={"100%"} maw={ACTIONS_MAX_WIDTH} {...wrapperProps}>
        {/* Primary action: the split button owns the full row. */}
        <Group gap={0} wrap={"nowrap"} w={"100%"}>
          <Button
            onClick={addUpdateModalUtils.open}
            loading={collectionEntryQuery.isLoading}
            h={actionSize}
            className="flex-1 rounded-tr-none rounded-br-none"
          >
            {primaryLabel}
          </Button>
          <GameInfoQuickAddMenu
            game={game}
            onPreferredPlatformSetupClick={preferredPlatformsModalUtils.open}
          >
            <ActionIcon
              variant="filled"
              size={actionSize}
              aria-label={t("game.tooltips.quickAdd")}
              className="rounded-tl-none rounded-bl-none border-0 border-l-[1px] border-body"
            >
              <IconChevronDown size={20} />
            </ActionIcon>
          </GameInfoQuickAddMenu>
        </Group>

        {/* Secondary actions share the row evenly, so they never wrap. */}
        <Group gap={"xs"} wrap={"nowrap"} w={"100%"}>
          <Tooltip label={favoriteLabel}>
            <ActionIcon
              aria-label={favoriteLabel}
              size={actionSize}
              variant="default"
              className="flex-1 w-auto"
              // `data-disabled` keeps the tooltip working: a native `disabled`
              // button swallows pointer events, so we'd lose the explanation.
              data-disabled={!gameInLibrary || undefined}
              aria-disabled={!gameInLibrary}
              onClick={toggleFavorite}
            >
              {gameInFavorites ? (
                <IconHeartFilled size={"1.05rem"} className={"text-brand"} />
              ) : (
                <IconHeart size={"1.05rem"} />
              )}
            </ActionIcon>
          </Tooltip>

          <Tooltip label={t("game.coverPicker.open")}>
            <ActionIcon
              aria-label={t("game.coverPicker.open")}
              size={actionSize}
              variant="default"
              className="flex-1 w-auto"
              onClick={coverPickerUtils.open}
            >
              <IconPhotoEdit size={"1.05rem"} />
            </ActionIcon>
          </Tooltip>

          {/*
            Touch devices have no hover, which Mantine's submenu relies on, so
            the current visibility keeps its own button there and the overflow
            menu only holds the destructive action.
          */}
          {onMobile && gameInLibrary && (
            <CollectionEntryVisibilityMenu
              gameId={game.id}
              value={visibility}
              size={actionSize}
              className="flex-1 w-auto"
            />
          )}

          {/* Not gated by the library: the card only needs the game. */}
          <Tooltip label={t("game.tooltips.share")}>
            <ActionIcon
              aria-label={t("game.tooltips.share")}
              size={actionSize}
              variant="default"
              className="flex-1 w-auto"
              onClick={shareModalUtils.open}
            >
              <IconShare size={"1.05rem"} />
            </ActionIcon>
          </Tooltip>

          {/*
            Entry-only actions (visibility, remove) live in the overflow menu.
            Without a library entry there is nothing to put in it.
          */}
          {gameInLibrary && (
            <Menu
              shadow={"md"}
              position={"bottom-end"}
              width={240}
              withinPortal
            >
              <Menu.Target>
                <Tooltip label={t("game.tooltips.moreActions")}>
                  <ActionIcon
                    aria-label={t("game.tooltips.moreActions")}
                    size={actionSize}
                    variant="default"
                    className="flex-1 w-auto"
                  >
                    <IconDots size={18} />
                  </ActionIcon>
                </Tooltip>
              </Menu.Target>
              <Menu.Dropdown>
                {!onMobile && (
                  <>
                    <CollectionEntryVisibilitySubmenu
                      gameId={game.id}
                      value={visibility}
                    />
                    <Menu.Divider />
                  </>
                )}
                <Menu.Item
                  color={"red"}
                  leftSection={<IconTrash size={16} />}
                  onClick={removeModalUtils.open}
                >
                  {t("game.tooltips.removeLibrary")}
                </Menu.Item>
              </Menu.Dropdown>
            </Menu>
          )}
        </Group>
      </Stack>
    </>
  );
};

interface HeroActionProps {
  label: string;
  caption: string;
  onClick: () => void;
  icon: ReactNode;
  className?: string;
  disabled?: boolean;
}

/** One labelled secondary action of the mobile hero (circle + caption). */
function HeroAction({
  label,
  caption,
  onClick,
  icon,
  className,
  disabled,
}: HeroActionProps) {
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center gap-1.5 lg:flex-none lg:gap-0">
      <Tooltip label={label}>
        <button
          type={"button"}
          aria-label={label}
          aria-disabled={disabled}
          data-disabled={disabled || undefined}
          onClick={disabled ? undefined : onClick}
          className={cn(disabled && "cursor-not-allowed opacity-60", className)}
        >
          {icon}
        </button>
      </Tooltip>
      <span className="max-w-full truncate text-[11px] leading-[13px] text-media-muted lg:hidden">
        {caption}
      </span>
    </div>
  );
}

const GameInfoActions = buildPresenterComponent(
  "GameInfoActions",
  DEFAULT_GameInfoActions,
);

export { GameInfoActions };
