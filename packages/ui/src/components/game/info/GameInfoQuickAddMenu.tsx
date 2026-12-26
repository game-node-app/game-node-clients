import {
  PreferredPlatformsViewModal,
  TextLink,
  TGameOrSearchGame,
  useOnMobile,
  usePreferredPlatforms,
} from "#@/components";
import { preferredPlatformsOptions } from "#@/components/preferred-platform/hooks/usePreferredPlatforms";
import { invalidateLibraryContentQueries } from "#@/components/library/util/invalidateLibraryContentQueries";
import {
  createErrorNotification,
  isNotFoundApiError,
  trackEvent,
} from "#@/util";
import { Menu, Text } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "@repo/locales";
import {
  CollectionEntry,
  CollectionsEntriesService,
} from "@repo/wrapper/server";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import React, { PropsWithChildren, useMemo, useState } from "react";
type CollectionEntryStatus = CollectionEntry.status;
const CollectionEntryStatus = CollectionEntry.status;

interface QuickAddMenuOption {
  labelKey: string;
  status: CollectionEntryStatus;
}

interface Props {
  game: TGameOrSearchGame;
  onPreferredPlatformSetupClick?: () => void;
  dropdownChildren?: React.ReactNode;
}

const GameInfoQuickAddMenu = ({
  game,
  onPreferredPlatformSetupClick,
  children,
  dropdownChildren,
}: PropsWithChildren<Props>) => {
  const { t } = useTranslation();
  const onMobile = useOnMobile();
  const queryClient = useQueryClient();

  const [isPreferredPlatformsModalOpened, preferredPlatformsModalUtils] =
    useDisclosure();
  const [menuOpened, setMenuOpened] = useState(false);

  // Only reads the preferred platforms once the menu is opened; until then the
  // request would be invisible work on every page with the quick-add button.
  const preferredPlatformsQuery = usePreferredPlatforms({
    enabled: menuOpened,
  });

  const QUICK_ADD_OPTIONS: QuickAddMenuOption[] = useMemo(
    () => [
      {
        labelKey: t("collectionEntry.statuses.playing"),
        status: CollectionEntryStatus.PLAYING,
      },
      {
        labelKey: t("collectionEntry.statuses.finished"),
        status: CollectionEntryStatus.FINISHED,
      },
      {
        labelKey: t("collectionEntry.statuses.planned"),
        status: CollectionEntryStatus.PLANNED,
      },
      {
        labelKey: t("collectionEntry.statuses.dropped"),
        status: CollectionEntryStatus.DROPPED,
      },
      {
        labelKey: t("collectionEntry.statuses.ongoing"),
        status: CollectionEntryStatus.ONGOING,
      },
    ],
    [t],
  );

  const quickAddMutation = useMutation({
    mutationFn: async (option: QuickAddMenuOption) => {
      // The menu just opened, so the read may still be in flight (or not
      // started): wait for it instead of deciding with an empty list.
      const preferredPlatforms =
        preferredPlatformsQuery.data ??
        (await queryClient.fetchQuery(preferredPlatformsOptions()));
      const enabledPreferredPlatforms = preferredPlatforms.filter(
        (p) => p.enabled,
      );
      if (enabledPreferredPlatforms.length === 0) {
        notifications.show({
          title: t("game.quickActions.noPreferredPlatformTitle"),
          message: (
            <Text>
              {t("game.quickActions.noPreferredPlatformMessage")}{" "}
              <TextLink
                href="#"
                onClick={(evt) => {
                  evt.preventDefault();
                  onPreferredPlatformSetupClick?.();
                }}
              >
                {onMobile ? t("actions.tapHere") : t("actions.clickHere")}
              </TextLink>{" "}
              {t("game.quickActions.preferredPlatformSetupSuffix")}
            </Text>
          ),
          color: "red",
          autoClose: 10000,
        });
        return;
      }

      let collectionEntry: CollectionEntry | undefined = undefined;
      let wasNotInLibrary: boolean;

      try {
        collectionEntry =
          await CollectionsEntriesService.collectionsEntriesControllerFindOwnEntryByGameIdV1(
            game.id!,
          );
        wasNotInLibrary = collectionEntry == null;
      } catch (err) {
        // A 404 is the only read error that proves the game was not in the
        // library; a failed read could still have updated an existing entry.
        wasNotInLibrary = isNotFoundApiError(err);
        console.log(
          "No existing collection entry found for game id. Proceeding to create one.",
          game.id,
        );
      }

      if (collectionEntry && collectionEntry.status === option.status) {
        notifications.show({
          title: t("game.quickActions.alreadyInStatusTitle"),
          message: t("game.quickActions.alreadyInStatusMessage"),
          color: "blue",
        });
        return;
      }

      const hasCollectionWithForcedStatus = collectionEntry?.collections.some(
        (c) => c.defaultEntryStatus,
      );

      if (hasCollectionWithForcedStatus) {
        notifications.show({
          title: t("game.quickActions.forcedStatusTitle"),
          message: t("game.quickActions.forcedStatusMessage"),
          color: "red",
        });
        return;
      }

      const collectionIds = collectionEntry?.collections.map((c) => c.id) ?? [];

      const existingPlatforms =
        collectionEntry?.ownedPlatforms.map((p) => p.id) ?? [];

      const preferredPlatformIds = enabledPreferredPlatforms.map(
        (p) => p.platformId,
      );

      const combinedPlatformIds = Array.from(
        new Set([...existingPlatforms, ...preferredPlatformIds]),
      );

      await CollectionsEntriesService.collectionsEntriesControllerCreateOrUpdateV1(
        {
          gameId: game.id!,
          platformIds: combinedPlatformIds,
          status: option.status,
          collectionIds: collectionIds,
        },
      );

      return {
        status: option.status,
        wasAdded: wasNotInLibrary,
      };
    },
    onError: createErrorNotification,
    onSuccess: (
      result: { status: CollectionEntryStatus; wasAdded: boolean } | undefined,
    ) => {
      if (!result) return;

      if (result.wasAdded) {
        trackEvent("game_added", {
          game_id: game.id!,
          status: result.status,
          surface: "quick_add",
        });
      }

      // The write creates or changes a library entry, so every read derived
      // from the library (grids, sidebar counts, badges) has to refetch.
      void invalidateLibraryContentQueries(queryClient);

      notifications.show({
        title: t("notifications.titles.success"),
        message: t("game.quickActions.statusUpdated"),
        color: "green",
      });
    },
  });

  return (
    <Menu
      shadow={"md"}
      position={"bottom-end"}
      keepMounted
      withinPortal
      zIndex={1000}
      opened={menuOpened}
      onChange={setMenuOpened}
      // The dropdown (quick statuses + visibility + remove) is taller than a
      // phone viewport, so floating-ui has to cap it to the space on the
      // chosen side; the dropdown itself scrolls instead of being clipped.
      middlewares={{ size: { padding: 8 } }}
    >
      <PreferredPlatformsViewModal
        opened={isPreferredPlatformsModalOpened}
        onClose={preferredPlatformsModalUtils.close}
      />
      <Menu.Target>{children}</Menu.Target>
      <Menu.Dropdown className={"overscroll-contain overflow-y-auto"}>
        <Menu.Label>{t("game.quickActions.menuLabel")}</Menu.Label>
        {QUICK_ADD_OPTIONS.map((option) => {
          return (
            <Menu.Item
              key={option.labelKey}
              onClick={() => {
                quickAddMutation.mutate(option);
              }}
            >
              <Text span className={"text-sm"}>
                {t("game.quickActions.menuActionLabel")}
              </Text>{" "}
              <Text className={"font-bold text-sm"} span>
                {t(option.labelKey as never)}
              </Text>
            </Menu.Item>
          );
        })}
        {dropdownChildren}
      </Menu.Dropdown>
    </Menu>
  );
};

export { GameInfoQuickAddMenu };
