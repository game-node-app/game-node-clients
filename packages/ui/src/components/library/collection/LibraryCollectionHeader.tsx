import { useState } from "react";
import { Menu, Skeleton } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import {
  IconArrowsSort,
  IconDotsVertical,
  IconPencil,
  IconPlus,
  IconTrash,
} from "@tabler/icons-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "@repo/locales";
import {
  CollectionsService,
  FindTranslationsRequestDto,
} from "@repo/wrapper/server";
import { useOpenGameSearch } from "#@/context";
import { useLibrary } from "#@/components/library/context/LibraryContext";
import { useCollection } from "#@/components/collection/hooks/useCollection";
import { useContentTranslation } from "#@/components/translation/hooks/useContentTranslation";
import {
  ContentTranslationSwap,
  ContentTranslationToggle,
} from "#@/components/translation/view/ContentTranslationToggle";
import { CollectionCreateOrUpdateModal } from "#@/components/collection/form/modal/CollectionCreateOrUpdateModal";
import {
  LIBRARY_MENU_DIVIDER_CLASS,
  LIBRARY_MENU_DROPDOWN_CLASS,
  LIBRARY_MENU_ITEM_CLASS,
} from "#@/components/library/desktop/menuStyles";
import { invalidateLibraryContentQueries } from "#@/components/library/util/invalidateLibraryContentQueries";
import { cn, createErrorNotification, Link, Modal, useRouter } from "#@/util";
import { getCollectionUpdatedAge } from "./getCollectionUpdatedAge";

const SECONDARY_BUTTON_CLASS =
  "inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-sm border border-nav-border bg-nav-raised px-4 text-sm font-medium text-nav-text transition-colors hover:bg-nav-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:cursor-not-allowed disabled:opacity-60";

const PRIMARY_BUTTON_CLASS =
  "inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-sm bg-brand px-4 text-sm font-semibold text-brand-filled-text transition-colors hover:bg-brand-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:cursor-not-allowed disabled:opacity-60";

const SKELETON_TONE = "[&::after]:!bg-nav-raised";

export interface LibraryCollectionHeaderProps {
  className?: string;
}

/**
 * W6 collection header: name, description and "<n> games · <visibility> ·
 * custom order · updated …" for every viewer, plus "Editar coleção",
 * "Adicionar jogos" and the ⋮ menu ("Reordenar jogos", remove) for the owner.
 * The sidebar keeps the collection highlighted. Responsive below 768 px.
 */
export function LibraryCollectionHeader({
  className,
}: LibraryCollectionHeaderProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const queryClient = useQueryClient();
  const openGameSearch = useOpenGameSearch();
  const {
    ownerId,
    collectionId,
    isOwner,
    query,
    patchQuery,
    setReorderMode,
    reorderMode,
    librarySummary,
  } = useLibrary();
  const collectionQuery = useCollection(collectionId);
  const collection = collectionQuery.data;
  const descriptionTranslation = useContentTranslation({
    sourceType: FindTranslationsRequestDto.sourceType.COLLECTION_DESCRIPTION,
    sourceId: collectionId,
    content: collectionQuery.data?.description,
    authorId: ownerId,
  });
  const [editOpened, setEditOpened] = useState(false);
  const [removeOpened, setRemoveOpened] = useState(false);

  const removeMutation = useMutation({
    mutationFn: () =>
      CollectionsService.collectionsControllerDeleteV1(collectionId!),
    onError: createErrorNotification,
    onSuccess: async () => {
      await invalidateLibraryContentQueries(queryClient);
      notifications.show({
        color: "green",
        message: t("library.collection.removeSuccess"),
      });
      setRemoveOpened(false);
      void router.push(`/library/${ownerId}`);
    },
  });

  const startReorder = () => {
    if (query.sort !== "userCustom" || query.dir !== "asc") {
      patchQuery({ sort: "userCustom", dir: "asc" });
    }
    setReorderMode(true);
  };

  const relativeTime = (value: string): string | undefined => {
    const age = getCollectionUpdatedAge(value);
    if (age == null) return undefined;
    if (age.unit === "justNow") return t("library.time.justNow");
    if (age.unit === "minutes") {
      return t("library.time.minutesAgo", { count: age.count });
    }
    if (age.unit === "hours") {
      return t("library.time.hoursAgo", { count: age.count });
    }
    if (age.unit === "days") {
      return t("library.time.daysAgo", { count: age.count });
    }
    if (age.unit === "months") {
      return t("library.time.monthsAgo", { count: age.count });
    }
    return t("library.time.yearsAgo", { count: age.count });
  };

  if (collectionQuery.isLoading) {
    return (
      <div
        className={cn("flex w-full flex-col gap-2", className)}
        data-slot="library-collection-header"
        aria-hidden
      >
        <Skeleton
          height={24}
          width="min(320px, 60%)"
          radius={4}
          className={SKELETON_TONE}
        />
        <Skeleton
          height={12}
          width="min(460px, 80%)"
          radius={4}
          className={SKELETON_TONE}
        />
        <Skeleton
          height={12}
          width="min(360px, 70%)"
          radius={4}
          className={SKELETON_TONE}
        />
      </div>
    );
  }

  const count =
    librarySummary?.collections?.find(
      (facet) => facet.collectionId === collectionId,
    )?.count ??
    collection?.entriesMap?.length ??
    0;
  const games = t("library.collection.games", { count });
  const visibility =
    collection?.isPublic === false
      ? t("library.collection.visibility.private")
      : t("library.collection.visibility.public");
  const order = t("library.collection.customOrder");
  const time = collection?.updatedAt
    ? relativeTime(collection.updatedAt)
    : undefined;
  const updated =
    time != null ? t("library.collection.updatedAgo", { time }) : undefined;
  const meta =
    updated != null
      ? t("library.collection.meta", {
          games,
          visibility,
          order,
          updated,
        })
      : `${games} · ${visibility} · ${order}`;

  return (
    <div
      className={cn(
        "flex w-full flex-col gap-3 lg:flex-row lg:items-start",
        className,
      )}
      data-slot="library-collection-header"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h1 className="truncate text-xl font-semibold text-nav-text sm:text-2xl">
          {collection?.name ?? ""}
        </h1>
        {collection?.description?.trim() ? (
          <div className="flex flex-col gap-0.5">
            <ContentTranslationSwap translation={descriptionTranslation}>
              <p className="text-sm text-nav-muted">
                {descriptionTranslation.content}
              </p>
            </ContentTranslationSwap>
            <ContentTranslationToggle translation={descriptionTranslation} />
          </div>
        ) : null}
        <p className="text-sm text-nav-muted">{meta}</p>
      </div>

      {isOwner ? (
        <div className="flex flex-wrap items-center gap-2 lg:justify-end">
          <button
            type="button"
            onClick={() => setEditOpened(true)}
            className={SECONDARY_BUTTON_CLASS}
          >
            <IconPencil size={16} aria-hidden />
            {t("library.collection.edit")}
          </button>

          {openGameSearch ? (
            <button
              type="button"
              onClick={openGameSearch}
              className={PRIMARY_BUTTON_CLASS}
            >
              <IconPlus size={16} aria-hidden />
              {t("library.collection.addGames")}
            </button>
          ) : (
            <Link href="/explore" className={PRIMARY_BUTTON_CLASS}>
              <IconPlus size={16} aria-hidden />
              {t("library.collection.addGames")}
            </Link>
          )}

          <Menu
            position="bottom-end"
            width={230}
            withinPortal
            shadow="xl"
            classNames={{ dropdown: LIBRARY_MENU_DROPDOWN_CLASS }}
          >
            <Menu.Target>
              <button
                type="button"
                aria-label={t("library.collection.menu")}
                className="inline-flex size-9 shrink-0 items-center justify-center rounded-md border border-nav-border bg-nav-surface text-nav-muted transition-colors hover:bg-nav-raised hover:text-nav-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
              >
                <IconDotsVertical size={16} aria-hidden />
              </button>
            </Menu.Target>
            <Menu.Dropdown>
              <Menu.Item
                className={LIBRARY_MENU_ITEM_CLASS}
                leftSection={<IconArrowsSort size={16} aria-hidden />}
                disabled={reorderMode}
                onClick={startReorder}
              >
                {t("library.collection.reorderGames")}
              </Menu.Item>
              <Menu.Divider className={LIBRARY_MENU_DIVIDER_CLASS} />
              <Menu.Item
                className={cn(
                  LIBRARY_MENU_ITEM_CLASS,
                  "text-status-danger-text",
                )}
                leftSection={<IconTrash size={16} aria-hidden />}
                onClick={() => setRemoveOpened(true)}
              >
                {t("collection.remove")}
              </Menu.Item>
            </Menu.Dropdown>
          </Menu>
        </div>
      ) : null}

      {isOwner ? (
        <CollectionCreateOrUpdateModal
          opened={editOpened}
          onClose={() => setEditOpened(false)}
          collectionId={collectionId}
        />
      ) : null}

      {isOwner ? (
        <Modal
          opened={removeOpened}
          onClose={() => setRemoveOpened(false)}
          title={t("collection.remove")}
          centered
        >
          <div className="flex flex-col gap-4">
            <p className="text-sm text-nav-text">
              {t("library.collection.removeConfirm", {
                name: collection?.name ?? "",
              })}
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setRemoveOpened(false)}
                className={SECONDARY_BUTTON_CLASS}
              >
                {t("actions.cancel")}
              </button>
              <button
                type="button"
                onClick={() => removeMutation.mutate()}
                disabled={removeMutation.isPending}
                className="inline-flex h-9 shrink-0 items-center justify-center rounded-sm bg-status-danger-text px-4 text-sm font-semibold text-on-danger transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:cursor-not-allowed disabled:opacity-60"
              >
                {t("collection.remove")}
              </button>
            </div>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
