import { useState } from "react";
import { Text, UnstyledButton } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import {
  IconBookmarkPlus,
  IconCheck,
  IconChevronRight,
  IconExternalLink,
  IconEye,
  IconPencil,
  IconPhoto,
  IconStarFilled,
  IconTrash,
} from "@tabler/icons-react";
import type { CollectionEntryListItemDto } from "@repo/wrapper/server";
import type { LibraryVisibilityLevel } from "#@/components/collection/collection-entry/visibility/LibraryVisibilityLevel";
import { useLibraryVisibilityOptions } from "#@/components/collection/collection-entry/visibility/useLibraryVisibilityOptions";
import {
  GAME_COVER_PLACEHOLDER,
  useGameCoverImage,
} from "#@/components/game/hooks/useGameCoverImage";
import { useGame } from "#@/components/game/hooks/useGame";
import { DEFAULT_GAME_INFO_VIEW_DTO } from "#@/components/game/info/GameInfoView";
import { ImageSize } from "#@/components/game/util/getSizedImageUrl";
import { LIBRARY_ENTRY_STATUSES } from "#@/components/library/state";
import { useLibraryOptional } from "#@/components/library/context/LibraryContext";
import { LibraryStatusDot } from "#@/components/library/primitives/LibraryStatusDot";
import { Modal, cn } from "#@/util";
import { LibraryEntryActionDialogs } from "./LibraryEntryActionDialogs";
import { useLibraryEntryActions } from "./useLibraryEntryActions";

export interface LibraryQuickActionsSheetProps {
  entry: CollectionEntryListItemDto | null;
  opened: boolean;
  onClose: () => void;
}

/**
 * Long-press quick actions sheet for mobile (Figma M6): cover, name, meta,
 * one-tap status chips and the cover-menu actions, with the long-press hint.
 * Rendered through the injected `Modal` so the app uses `ion-modal` as a
 * bottom sheet.
 */
export function LibraryQuickActionsSheet({
  entry,
  opened,
  onClose,
}: LibraryQuickActionsSheetProps) {
  return (
    <Modal
      opened={opened && entry != null}
      onClose={onClose}
      withCloseButton={false}
      padding={0}
      breakpoints={[0.85, 1]}
      initialBreakpoint={0.85}
      classNames={{ body: "p-0" }}
    >
      {entry ? (
        <LibraryQuickActionsSheetBody entry={entry} onClose={onClose} />
      ) : null}
    </Modal>
  );
}

interface LibraryQuickActionsSheetBodyProps {
  entry: CollectionEntryListItemDto;
  onClose: () => void;
}

function LibraryQuickActionsSheetBody({
  entry,
  onClose,
}: LibraryQuickActionsSheetBodyProps) {
  const { t, i18n } = useTranslation();
  const actions = useLibraryEntryActions(entry);
  const library = useLibraryOptional();
  const gameQuery = useGame(entry.gameId, DEFAULT_GAME_INFO_VIEW_DTO);
  const { src, onError } = useGameCoverImage(
    gameQuery.data ?? entry.game,
    ImageSize.COVER_BIG_2X,
  );
  const visibilityOptions = useLibraryVisibilityOptions();
  const [visibilityOpened, setVisibilityOpened] = useState(false);

  const locale = i18n.resolvedLanguage || i18n.language || "en";
  const game = gameQuery.data ?? entry.game;
  const releaseDate = game?.firstReleaseDate;
  const year =
    releaseDate != null && !Number.isNaN(new Date(releaseDate).getTime())
      ? String(new Date(releaseDate).getFullYear())
      : undefined;
  const platform =
    entry.ownedPlatforms[0]?.abbreviation ??
    entry.ownedPlatforms[0]?.name ??
    undefined;
  const playtimeLabel =
    entry.playtimeSeconds > 0
      ? t("library.cover.hours", {
          hours: new Intl.NumberFormat(locale, {
            maximumFractionDigits: 0,
          }).format(Math.max(1, Math.round(entry.playtimeSeconds / 3600))),
        })
      : undefined;
  const ratingLabel =
    entry.rating != null && entry.rating > 0
      ? new Intl.NumberFormat(locale, {
          minimumFractionDigits: 1,
          maximumFractionDigits: 1,
        }).format(entry.rating)
      : undefined;

  const meta =
    year != null &&
    platform != null &&
    playtimeLabel != null &&
    ratingLabel != null
      ? t("library.quick.meta", {
          year,
          platform,
          playtime: playtimeLabel,
          rating: ratingLabel,
        })
      : [year, platform, playtimeLabel, ratingLabel && `★ ${ratingLabel}`]
          .filter((part): part is string => part != null && part.length > 0)
          .join(" · ");

  const currentVisibility =
    visibilityOptions.find((option) => option.value === entry.visibility) ??
    visibilityOptions[0];

  const rowClassName =
    "flex w-full items-center gap-3 px-3.5 py-[13px] text-left text-sm text-nav-text hover:bg-nav-raised";

  return (
    <div
      className="flex w-full flex-col bg-nav-surface text-nav-text"
      data-slot="library-quick-actions-sheet"
    >
      <div className="flex w-full justify-center pb-1 pt-2" aria-hidden>
        <span className="h-1 w-9 rounded-full bg-line-strong" />
      </div>

      <div className="flex items-center gap-3 px-4 pb-3 pt-2">
        <img
          src={src ?? GAME_COVER_PLACEHOLDER}
          alt={t("library.cover.coverAlt", { title: game?.name ?? "game" })}
          onError={onError}
          className="h-[58px] w-[44px] shrink-0 rounded-md object-cover"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="truncate text-base font-semibold text-nav-text">
            {game?.name ?? entry.game.name}
          </p>
          <p className="truncate text-xs text-nav-muted" data-slot="meta">
            {meta}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3.5 px-4 pb-7">
        <Text className="text-[10px] font-semibold uppercase text-dimmed-1">
          {t("library.quick.status")}
        </Text>

        <div className="flex flex-wrap gap-2" role="group">
          {LIBRARY_ENTRY_STATUSES.map((status) => {
            const isCurrent = status === entry.status;

            return (
              <button
                key={status}
                type="button"
                aria-pressed={isCurrent}
                onClick={() => actions.setStatus(status)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-medium transition-colors",
                  isCurrent
                    ? "border-brand bg-brand/[0.12] text-brand"
                    : "border-nav-border bg-nav-canvas text-nav-text hover:bg-nav-raised",
                )}
                data-slot="library-quick-status"
                data-status={status}
              >
                <LibraryStatusDot status={status} size={7} />
                {t(`library.status.${status}`)}
                {isCurrent ? <IconCheck size={12} aria-hidden /> : null}
              </button>
            );
          })}
        </div>

        <div className="flex w-full flex-col overflow-hidden rounded-xl border border-nav-border bg-nav-canvas">
          <UnstyledButton
            type="button"
            className={rowClassName}
            onClick={actions.openCollectionPicker}
          >
            <IconBookmarkPlus
              size={18}
              aria-hidden
              className="text-nav-muted"
            />
            <span className="flex-1">{t("library.quick.addToCollection")}</span>
            <IconChevronRight size={14} aria-hidden className="text-dimmed-1" />
          </UnstyledButton>

          <SheetDivider />

          <UnstyledButton
            type="button"
            className={rowClassName}
            onClick={actions.toggleFavorite}
          >
            <IconStarFilled
              size={18}
              aria-hidden
              className={entry.isFavorite ? "text-brand" : "text-nav-muted"}
            />
            <span className="flex-1">
              {entry.isFavorite
                ? t("library.quick.removeFromFavorites")
                : t("library.quick.addToFavorites")}
            </span>
            <IconChevronRight size={14} aria-hidden className="text-dimmed-1" />
          </UnstyledButton>

          <SheetDivider />

          <UnstyledButton
            type="button"
            className={rowClassName}
            onClick={() => {
              // Inside the library, "Quick edit" opens the game panel (the
              // mobile bottom sheet); other hosts keep the standalone dialog.
              if (library != null) {
                library.openPanel(entry);
                onClose();
                return;
              }
              actions.openEdit();
            }}
            data-slot="library-quick-edit"
          >
            <IconPencil size={18} aria-hidden className="text-nav-muted" />
            <span className="flex-1">{t("library.actions.quickEdit")}</span>
            <IconChevronRight size={14} aria-hidden className="text-dimmed-1" />
          </UnstyledButton>

          <SheetDivider />

          <UnstyledButton
            type="button"
            className={rowClassName}
            onClick={actions.openChangeCover}
          >
            <IconPhoto size={18} aria-hidden className="text-nav-muted" />
            <span className="flex-1">{t("library.quick.changeCover")}</span>
            <IconChevronRight size={14} aria-hidden className="text-dimmed-1" />
          </UnstyledButton>

          <SheetDivider />

          <UnstyledButton
            type="button"
            className={rowClassName}
            aria-expanded={visibilityOpened}
            onClick={() => setVisibilityOpened((open) => !open)}
          >
            <IconEye size={18} aria-hidden className="text-nav-muted" />
            <span className="flex-1">
              {t("library.quick.visibility", {
                level: t(
                  `library.actions.visibilityLevels.${currentVisibility.value}`,
                ),
              })}
            </span>
            <IconChevronRight
              size={14}
              aria-hidden
              className={cn(
                "text-dimmed-1 transition-transform",
                visibilityOpened && "rotate-90",
              )}
            />
          </UnstyledButton>

          {visibilityOpened ? (
            <div className="flex flex-wrap gap-2 px-3.5 py-3">
              {visibilityOptions.map((option) => {
                const isCurrent = option.value === entry.visibility;

                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={isCurrent}
                    onClick={() => {
                      actions.setVisibility(
                        option.value as LibraryVisibilityLevel,
                      );
                      setVisibilityOpened(false);
                    }}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-medium",
                      isCurrent
                        ? "border-brand bg-brand/[0.12] text-brand"
                        : "border-nav-border bg-nav-canvas text-nav-text",
                    )}
                  >
                    {t(`library.actions.visibilityLevels.${option.value}`)}
                    {isCurrent ? <IconCheck size={12} aria-hidden /> : null}
                  </button>
                );
              })}
            </div>
          ) : null}

          <SheetDivider />

          <UnstyledButton
            type="button"
            className={rowClassName}
            onClick={() => {
              actions.openGamePage();
              onClose();
            }}
          >
            <IconExternalLink
              size={18}
              aria-hidden
              className="text-nav-muted"
            />
            <span className="flex-1">{t("library.quick.openGamePage")}</span>
          </UnstyledButton>

          <SheetDivider />

          <UnstyledButton
            type="button"
            className={cn(rowClassName, "text-status-danger-text")}
            onClick={actions.requestRemove}
          >
            <IconTrash size={18} aria-hidden />
            <span className="flex-1">{t("library.quick.remove")}</span>
          </UnstyledButton>
        </div>

        <Text size="xs" className="text-dimmed-1">
          {t("library.quick.hint")}
        </Text>
      </div>

      <LibraryEntryActionDialogs
        entry={entry}
        actions={actions}
        onRemoved={() => onClose()}
      />
    </div>
  );
}

/** Figma M6: 1px line-token divider between the action rows. */
function SheetDivider() {
  return <div aria-hidden className="h-px w-full shrink-0 bg-line" />;
}
