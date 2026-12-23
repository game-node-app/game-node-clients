import { lazy, Suspense, useEffect, useState } from "react";
import { Menu } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import {
  IconChevronDown,
  IconClock,
  IconDots,
  IconExternalLink,
  IconFolderPlus,
  IconHeart,
  IconHeartFilled,
} from "@tabler/icons-react";
import type {
  CollectionEntry,
  CollectionEntryListItemDto,
  Game,
} from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { CenteredLoading } from "#@/components/general/CenteredLoading";
import { useReviewForUserIdAndGameId } from "#@/components/review/hooks/useReviewForUserIdAndGameId";
import { CollectionEntryEditModal } from "#@/components/collection/collection-entry/form/modal/CollectionEntryEditModal";
import { LibraryEntryActionDialogs } from "#@/components/library/actions/LibraryEntryActionDialogs";
import { LibraryStatusMenuItems } from "#@/components/library/actions/LibraryStatusMenuItems";
import type { LibraryEntryActions } from "#@/components/library/actions/useLibraryEntryActions";
import { cn, Modal, useRouter } from "#@/util";
import {
  REVIEW_EDITOR_MODAL_CLASS_NAMES,
  REVIEW_EDITOR_MODAL_STYLES,
} from "../../../game/info/review/editor/reviewEditorModalConfig";

// Both editors pull in heavy dependencies (Tiptap, react-hook-form, dates), so
// they only load once the dialog is opened.
const GameInfoReviewEditorView = lazy(() =>
  import("../../../game/info/review/editor/GameInfoReviewEditorView").then(
    (module) => ({ default: module.GameInfoReviewEditorView }),
  ),
);

const PlaytimeSubmitForm = lazy(() =>
  import("../../../playtime/PlaytimeSubmitForm").then((module) => ({
    default: module.PlaytimeSubmitForm,
  })),
);

const actionButtonClassName = cn(
  "inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-media-content-scrim px-[18px] text-sm font-semibold text-media transition-colors hover:bg-media-scrim-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-media",
);

/**
 * `useLibraryEntryActions` expects the listing DTO while the hero reads the
 * viewer's own entry. They share every field the actions touch; the listing
 * fields the own entry does not carry are filled with neutral values. When the
 * game is not in the library a placeholder keeps the hook called
 * unconditionally (its owner guard turns every write into a no-op).
 */
const EMPTY_ACTIONS_ENTRY = {
  id: "",
  gameId: 0,
  libraryUserId: "",
  status: "planned",
  isFavorite: false,
  visibility: "public",
  collections: [],
  collectionsMap: [],
  ownedPlatforms: [],
  library: null,
  game: null,
  rating: null,
  playtimeSeconds: 0,
  finishedAt: null,
  startedAt: null,
  droppedAt: null,
  plannedAt: null,
  createdAt: "",
  updatedAt: "",
} as unknown as CollectionEntryListItemDto;

export function toHomeV5ActionsEntry(
  entry: CollectionEntry | null | undefined,
): CollectionEntryListItemDto {
  if (!entry) return EMPTY_ACTIONS_ENTRY;
  return {
    ...entry,
    rating: null,
    playtimeSeconds: 0,
  } as unknown as CollectionEntryListItemDto;
}

export interface HomeV5HeroActionsProps {
  layout: "web" | "mobile";
  game: Game;
  /** Viewer's library entry, or `null` when the game is not in the library. */
  entry: CollectionEntry | null | undefined;
  /** Actions of the viewer's library entry (from `useLibraryEntryActions`). */
  actions: LibraryEntryActions;
  /** "Informar horas" only exists for games without a synced store. */
  showLogPlaytime: boolean;
  /**
   * Called with +1 when a menu or dialog of these actions opens and -1 when it
   * closes (or unmounts), so the hero can stay on this game meanwhile.
   */
  onHoldChange?: (delta: 1 | -1) => void;
}

/** Holds the hero on the current game while `open`. */
function useHeroHold(
  open: boolean,
  onHoldChange: HomeV5HeroActionsProps["onHoldChange"],
) {
  useEffect(() => {
    if (!open || !onHoldChange) return;
    onHoldChange(1);
    return () => onHoldChange(-1);
  }, [open, onHoldChange]);
}

/**
 * "Ações do jogo" of the hero: library status (menu), review and ⋯ menu in the
 * annotated order (open game page, favorite, add to a collection, inform
 * hours). A game outside the library swaps the status button for "Adicionar à
 * estante" and has no review action: reviews require a library entry.
 */
export function HomeV5HeroActions({
  layout,
  game,
  entry,
  actions,
  showLogPlaytime,
  onHoldChange,
}: HomeV5HeroActionsProps) {
  if (entry) {
    return (
      <OwnedHeroActions
        layout={layout}
        game={game}
        entry={entry}
        actions={actions}
        showLogPlaytime={showLogPlaytime}
        onHoldChange={onHoldChange}
      />
    );
  }

  return (
    <UnlistedHeroActions
      layout={layout}
      game={game}
      showLogPlaytime={showLogPlaytime}
      onHoldChange={onHoldChange}
    />
  );
}

interface InternalActionsProps {
  layout: "web" | "mobile";
  game: Game;
  showLogPlaytime: boolean;
  onHoldChange: HomeV5HeroActionsProps["onHoldChange"];
}

function getActionsRowClassName(layout: "web" | "mobile") {
  return cn(
    "flex w-full min-w-0 items-center",
    layout === "web" ? "gap-[10px]" : "gap-2",
  );
}

function OwnedHeroActions({
  layout,
  game,
  entry,
  actions,
  showLogPlaytime,
  onHoldChange,
}: InternalActionsProps & {
  entry: CollectionEntry;
  actions: LibraryEntryActions;
}) {
  const { t } = useTranslation();
  const statusLabel = t(`library.status.${entry.status}`);
  const [statusOpened, setStatusOpened] = useState(false);
  useHeroHold(
    statusOpened ||
      actions.editOpened ||
      actions.coverOpened ||
      actions.collectionPickerOpened ||
      actions.removeOpened,
    onHoldChange,
  );

  return (
    <>
      <div className={getActionsRowClassName(layout)}>
        <Menu
          opened={statusOpened}
          onChange={setStatusOpened}
          position="bottom-start"
          width={210}
          radius="lg"
          shadow="lg"
          withinPortal
          classNames={{
            dropdown: "border border-line-strong bg-nav-raised p-1.5",
            item: "rounded-lg",
          }}
        >
          <Menu.Target>
            <button
              type="button"
              className={cn(
                actionButtonClassName,
                "px-4",
                layout === "mobile" && "min-w-0 flex-1 justify-between",
              )}
              aria-label={t("home.v5.hero.actions.changeStatus", {
                status: statusLabel,
              })}
            >
              <span className="truncate">{statusLabel}</span>
              <IconChevronDown size={16} aria-hidden className="shrink-0" />
            </button>
          </Menu.Target>
          <Menu.Dropdown>
            <LibraryStatusMenuItems
              value={entry.status}
              onSelect={actions.setStatus}
              showShortcuts={false}
            />
          </Menu.Dropdown>
        </Menu>

        <HeroReviewButton
          layout={layout}
          gameId={game.id}
          onHoldChange={onHoldChange}
        />

        <HeroMoreMenu
          gameId={game.id}
          showLogPlaytime={showLogPlaytime}
          isFavorite={entry.isFavorite}
          onToggleFavorite={actions.toggleFavorite}
          onAddToCollection={actions.addToCollections}
          onHoldChange={onHoldChange}
        />
      </div>

      <LibraryEntryActionDialogs entry={actions.entry} actions={actions} />
    </>
  );
}

function UnlistedHeroActions({
  layout,
  game,
  showLogPlaytime,
  onHoldChange,
}: InternalActionsProps) {
  const { t } = useTranslation();
  const [addOpened, setAddOpened] = useState(false);
  useHeroHold(addOpened, onHoldChange);

  return (
    <>
      <div className={getActionsRowClassName(layout)}>
        <button
          type="button"
          className={cn(
            actionButtonClassName,
            "px-4",
            layout === "mobile" && "min-w-0 flex-1",
          )}
          onClick={() => setAddOpened(true)}
        >
          <span className="truncate">
            {t("home.v5.hero.actions.addToShelf")}
          </span>
        </button>

        <HeroMoreMenu
          gameId={game.id}
          showLogPlaytime={showLogPlaytime}
          onHoldChange={onHoldChange}
        />
      </div>

      <CollectionEntryEditModal
        opened={addOpened}
        onClose={() => setAddOpened(false)}
        gameId={game.id}
      />
    </>
  );
}

function HeroReviewButton({
  layout,
  gameId,
  onHoldChange,
}: {
  layout: "web" | "mobile";
  gameId: number;
  onHoldChange: HomeV5HeroActionsProps["onHoldChange"];
}) {
  const { t } = useTranslation();
  const userId = useUserId();
  const reviewQuery = useReviewForUserIdAndGameId(userId, gameId);
  const [opened, setOpened] = useState(false);
  useHeroHold(opened, onHoldChange);
  const hasReview = reviewQuery.data != null;

  return (
    <>
      <button
        type="button"
        className={cn(
          actionButtonClassName,
          layout === "mobile" && "min-w-0 flex-1",
        )}
        onClick={() => setOpened(true)}
      >
        <span className="truncate">
          {hasReview
            ? t("home.v5.hero.actions.editReview")
            : t("home.v5.hero.actions.review")}
        </span>
      </button>

      <Modal
        opened={opened}
        onClose={() => setOpened(false)}
        withCloseButton={false}
        padding={0}
        styles={REVIEW_EDITOR_MODAL_STYLES}
        classNames={REVIEW_EDITOR_MODAL_CLASS_NAMES}
      >
        {opened && (
          <Suspense fallback={<CenteredLoading />}>
            <GameInfoReviewEditorView
              gameId={gameId}
              onCancel={() => setOpened(false)}
              onSaved={() => setOpened(false)}
            />
          </Suspense>
        )}
      </Modal>
    </>
  );
}

interface HeroMoreMenuProps {
  gameId: number;
  showLogPlaytime: boolean;
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
  onAddToCollection?: () => void;
  onHoldChange: HomeV5HeroActionsProps["onHoldChange"];
}

function HeroMoreMenu({
  gameId,
  showLogPlaytime,
  isFavorite = false,
  onToggleFavorite,
  onAddToCollection,
  onHoldChange,
}: HeroMoreMenuProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const [menuOpened, setMenuOpened] = useState(false);
  const [playtimeOpened, setPlaytimeOpened] = useState(false);
  useHeroHold(menuOpened || playtimeOpened, onHoldChange);

  const closePlaytime = () => setPlaytimeOpened(false);

  return (
    <>
      <Menu
        opened={menuOpened}
        onChange={setMenuOpened}
        position="bottom-end"
        width={240}
        radius="lg"
        shadow="lg"
        withinPortal
        classNames={{
          dropdown: "border border-line-strong bg-nav-raised p-1.5",
          item: "rounded-lg",
        }}
      >
        <Menu.Target>
          <button
            type="button"
            aria-label={t("home.v5.hero.actions.more")}
            className={cn(actionButtonClassName, "size-11 px-0")}
          >
            <IconDots size={18} aria-hidden />
          </button>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Item
            leftSection={<IconExternalLink size={16} />}
            onClick={() => void router.push(`/game/${gameId}`)}
          >
            {t("home.v5.hero.actions.openGamePage")}
          </Menu.Item>

          {onToggleFavorite && (
            <Menu.Item
              leftSection={
                isFavorite ? (
                  <IconHeartFilled size={16} className={"text-brand"} />
                ) : (
                  <IconHeart size={16} />
                )
              }
              onClick={onToggleFavorite}
            >
              {isFavorite
                ? t("home.v5.hero.actions.unfavorite")
                : t("home.v5.hero.actions.favorite")}
            </Menu.Item>
          )}

          {onAddToCollection && (
            <Menu.Item
              leftSection={<IconFolderPlus size={16} />}
              onClick={onAddToCollection}
            >
              {t("home.v5.hero.actions.addToCollection")}
            </Menu.Item>
          )}

          {showLogPlaytime && (
            <Menu.Item
              leftSection={<IconClock size={16} />}
              onClick={() => setPlaytimeOpened(true)}
            >
              {t("home.v5.hero.actions.logPlaytime")}
            </Menu.Item>
          )}
        </Menu.Dropdown>
      </Menu>

      <Modal
        opened={playtimeOpened}
        onClose={closePlaytime}
        title={t("playtime.titles.submitPlaySession")}
      >
        {playtimeOpened && (
          <Suspense fallback={<CenteredLoading />}>
            <PlaytimeSubmitForm gameId={gameId} onClose={closePlaytime} />
          </Suspense>
        )}
      </Modal>
    </>
  );
}
