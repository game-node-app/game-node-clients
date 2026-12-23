import { useMemo, useState, type ReactNode } from "react";
import {
  closestCenter,
  DndContext,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  rectSortingStrategy,
  SortableContext,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ActionIcon,
  Badge,
  Button,
  Group,
  Paper,
  Stack,
  Text,
  Textarea,
  TextInput,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import {
  IconArrowDown,
  IconArrowUp,
  IconBulb,
  IconEyeOff,
  IconGripVertical,
  IconHeart,
  IconPencil,
  IconPhoto,
  IconPlus,
  IconShare,
  IconTrash,
} from "@tabler/icons-react";
import { useI18nContext, useTranslation } from "@repo/locales";
import {
  FindTranslationsRequestDto,
  type CaptureAlbumItemResponseDto,
  type CaptureResponseDto,
} from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { ActionConfirm } from "#@/components/general/ActionConfirm";
import { CenteredErrorMessage } from "#@/components/general/CenteredErrorMessage";
import { CenteredLoading } from "#@/components/general/CenteredLoading";
import { useUserProfile } from "#@/components/profile/hooks/useUserProfile";
import { useContentTranslation } from "#@/components/translation/hooks/useContentTranslation";
import {
  ContentTranslationSwap,
  ContentTranslationToggle,
} from "#@/components/translation/view/ContentTranslationToggle";
import { cn, Link, Modal } from "#@/util";
import { useCaptureAlbum } from "../hooks/useCaptureAlbum";
import {
  useAddAlbumItemsMutation,
  useRemoveAlbumItemMutation,
  useUpdateAlbumMutation,
} from "../hooks/useCaptureMutations";
import { useUserCaptures } from "../hooks/useUserCaptures";
import { CaptureTile } from "../primitives/CaptureTile";
import {
  formatCompactCount,
  formatCapturePlaytimeHours,
  getCaptureAlbumShareUrl,
} from "../util/captureConstants";
import { PageSkeleton } from "#@/components/general/PageSkeleton";

const MOMENT_LABEL_KEYS = {
  landscape: "captures.moments.landscape",
  boss: "captures.moments.boss",
  photo_mode: "captures.moments.photo_mode",
  build: "captures.moments.build",
  achievement: "captures.moments.achievement",
  funny: "captures.moments.funny",
  endgame: "captures.moments.endgame",
} as const;

const VISIBILITY_LABEL_KEYS = {
  public: "captures.visibility.publicAdjective",
  followers: "captures.visibility.followers",
  private: "captures.visibility.private",
} as const;

const ADD_CHAPTER_PAGE_SIZE = 48;

function chapterNumber(index: number): string {
  return String(index + 1).padStart(2, "0");
}

function formatYears(
  earliestYear?: number | null,
  latestYear?: number | null,
): string | null {
  if (earliestYear == null && latestYear == null) return null;
  if (earliestYear == null) return String(latestYear);
  if (latestYear == null || earliestYear === latestYear) {
    return String(earliestYear);
  }

  return `${earliestYear}–${latestYear}`;
}

interface ChapterCardProps {
  item: CaptureAlbumItemResponseDto;
  index: number;
  total: number;
  isOwner: boolean;
  /** The owner has this chapter's editor open: the card keeps the original. */
  isEditing: boolean;
  dragDisabled: boolean;
  isDragging: boolean;
  onOpen: () => void;
  onEdit: () => void;
  onRemove: () => void;
  onMove: (delta: -1 | 1) => void;
}

function ChapterCardContent({
  item,
  index,
  total,
  isOwner,
  isEditing,
  dragDisabled,
  isDragging,
  dragHandle,
  onOpen,
  onEdit,
  onRemove,
  onMove,
}: ChapterCardProps & { dragHandle?: ReactNode }) {
  const { t } = useTranslation();
  const { language } = useI18nContext();

  const gameName = item.capture.game?.name ?? t("captures.common.unknownGame");
  const title = item.chapterTitle || gameName;
  const hasNarrativeText = !!item.narrativeText;
  // Both hooks stay mounted (rules of hooks); only the text on screen translates.
  const narrativeTextTranslation = useContentTranslation({
    sourceType:
      FindTranslationsRequestDto.sourceType.CAPTURE_ALBUM_ITEM_NARRATIVE,
    sourceId: item.id,
    content: item.narrativeText,
    authorId: item.capture.profileUserId,
    enabled: hasNarrativeText,
  });
  const captionTranslation = useContentTranslation({
    sourceType: FindTranslationsRequestDto.sourceType.CAPTURE_CAPTION,
    sourceId: item.capture.id,
    content: item.capture.caption,
    authorId: item.capture.profileUserId,
    enabled: !hasNarrativeText,
  });
  const narrativeTranslation = hasNarrativeText
    ? narrativeTextTranslation
    : captionTranslation;
  const narrative = narrativeTranslation.content;
  const spoilerHours =
    item.capture.isSpoiler && item.capture.spoilerThresholdMinutes != null
      ? formatCapturePlaytimeHours(item.capture.spoilerThresholdMinutes)
      : null;
  const moments = item.capture.moments
    .map((moment) => t(MOMENT_LABEL_KEYS[moment]))
    .join(" · ");

  const numberLabel = chapterNumber(index);
  const moveUpLabel = `${t("captures.albums.chapterPrefix", {
    number: numberLabel,
  })} ↑`;
  const moveDownLabel = `${t("captures.albums.chapterPrefix", {
    number: numberLabel,
  })} ↓`;

  return (
    <Paper
      className={cn(
        "flex flex-col gap-3 rounded-md border border-line bg-paper-1 p-4",
        isDragging && "relative z-20 opacity-80 shadow-xl",
      )}
    >
      <div className={"flex items-start justify-between gap-2"}>
        <span
          className={
            "text-brand-4 min-w-0 truncate text-xs font-semibold uppercase tracking-wide"
          }
        >
          {t("captures.albums.chapterPrefix", {
            number: numberLabel,
          })}{" "}
          · {title}
        </span>

        {isOwner && (
          <Group gap={2} wrap={"nowrap"} className={"shrink-0"}>
            {dragHandle}
            <ActionIcon
              size={"sm"}
              variant={"subtle"}
              color={"gray"}
              disabled={dragDisabled || index === 0}
              onClick={() => onMove(-1)}
              aria-label={moveUpLabel}
              title={moveUpLabel}
            >
              <IconArrowUp size={14} aria-hidden />
            </ActionIcon>
            <ActionIcon
              size={"sm"}
              variant={"subtle"}
              color={"gray"}
              disabled={dragDisabled || index === total - 1}
              onClick={() => onMove(1)}
              aria-label={moveDownLabel}
              title={moveDownLabel}
            >
              <IconArrowDown size={14} aria-hidden />
            </ActionIcon>
            <ActionIcon
              size={"sm"}
              variant={"subtle"}
              color={"gray"}
              onClick={onEdit}
              aria-label={t("actions.edit")}
              title={t("actions.edit")}
            >
              <IconPencil size={14} aria-hidden />
            </ActionIcon>
            <ActionIcon
              size={"sm"}
              variant={"subtle"}
              className={"text-status-danger-text"}
              onClick={onRemove}
              aria-label={t("actions.delete")}
              title={t("actions.delete")}
            >
              <IconTrash size={14} aria-hidden />
            </ActionIcon>
          </Group>
        )}
      </div>

      <CaptureTile capture={item.capture} onClick={onOpen} />

      {narrative && (
        <div className={"flex flex-col gap-0.5"}>
          <ContentTranslationSwap translation={narrativeTranslation}>
            <Text
              component={"p"}
              size={"sm"}
              className={"m-0 leading-relaxed text-foreground"}
            >
              “{narrative}”
            </Text>
          </ContentTranslationSwap>
          {!isEditing && (
            <ContentTranslationToggle translation={narrativeTranslation} />
          )}
        </div>
      )}

      <Group gap={8} wrap={"wrap"} className={"text-xs text-muted"}>
        {moments && <span>{moments}</span>}
        {spoilerHours != null && (
          <Badge
            color={"yellow"}
            variant={"light"}
            size={"xs"}
            leftSection={<IconEyeOff size={10} aria-hidden />}
          >
            {t("captures.common.atHours", { hours: spoilerHours })}
          </Badge>
        )}
        <span className={"ml-auto inline-flex items-center gap-1"}>
          <IconHeart size={12} aria-hidden />
          {formatCompactCount(item.capture.likesCount, language)}
        </span>
      </Group>
    </Paper>
  );
}

function SortableChapterCard(props: ChapterCardProps) {
  const { t } = useTranslation();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: props.item.id, disabled: props.dragDisabled });

  const dragHandle = props.isOwner ? (
    <ActionIcon
      size={"sm"}
      variant={"subtle"}
      color={"gray"}
      disabled={props.dragDisabled}
      aria-label={t("captures.albums.editorTip")}
      title={t("captures.albums.editorTip")}
      {...attributes}
      {...listeners}
    >
      <IconGripVertical size={14} aria-hidden />
    </ActionIcon>
  ) : undefined;

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
    >
      <ChapterCardContent
        {...props}
        isDragging={isDragging}
        dragHandle={dragHandle}
      />
    </div>
  );
}

export interface CaptureAlbumViewProps {
  albumId: string;
  profileUserId?: string;
  onOpenViewer: (
    captures: CaptureResponseDto[],
    initialIndex: number,
    contextTitle?: string,
  ) => void;
  onBackToCaptures?: () => void;
}

/**
 * W2b · narrated album page: intro quote, ordered chapters with inline
 * narrative, owner reordering (drag or ↑ ↓), chapter editor and chapter
 * picker, plus the share action.
 */
export function CaptureAlbumView({
  albumId,
  profileUserId: profileUserIdProp,
  onOpenViewer,
  onBackToCaptures,
}: CaptureAlbumViewProps) {
  const { t } = useTranslation();
  const ownUserId = useUserId();
  const albumQuery = useCaptureAlbum(albumId);
  const album = albumQuery.data;
  const profileUserId = album?.profileUserId ?? profileUserIdProp;
  const profileQuery = useUserProfile(profileUserId);
  const profile = profileQuery.data;
  const isOwner = !!album && !!ownUserId && ownUserId === album.profileUserId;
  const introTranslation = useContentTranslation({
    sourceType: FindTranslationsRequestDto.sourceType.CAPTURE_ALBUM_INTRO,
    sourceId: albumId,
    content: album?.intro,
    authorId: album?.profileUserId,
  });

  const updateAlbum = useUpdateAlbumMutation();
  const addItems = useAddAlbumItemsMutation();
  const removeItem = useRemoveAlbumItemMutation();

  const [introEditing, setIntroEditing] = useState(false);
  const [introDraft, setIntroDraft] = useState("");
  const [editingItem, setEditingItem] =
    useState<CaptureAlbumItemResponseDto | null>(null);
  const [chapterTitleDraft, setChapterTitleDraft] = useState("");
  const [narrativeDraft, setNarrativeDraft] = useState("");
  const [removingItem, setRemovingItem] =
    useState<CaptureAlbumItemResponseDto | null>(null);

  const [addChapterOpened, setAddChapterOpened] = useState(false);
  const [selectedCaptureId, setSelectedCaptureId] = useState<string | null>(
    null,
  );
  const [newChapterTitle, setNewChapterTitle] = useState("");
  const [newChapterNarrative, setNewChapterNarrative] = useState("");

  const addChapterCaptures = useUserCaptures({
    userId: isOwner ? album?.profileUserId : undefined,
    excludeAlbumId: albumId,
    limit: ADD_CHAPTER_PAGE_SIZE,
    enabled: addChapterOpened && isOwner,
  });

  // The server already leaves the album's captures out; this only hides a
  // capture added a moment ago until the invalidated list refetches.
  const availableCaptures = useMemo(() => {
    const inAlbum = new Set(album?.items.map((item) => item.captureId) ?? []);

    return (
      addChapterCaptures.data?.pages.flatMap((page) => page.data) ?? []
    ).filter((capture) => !inAlbum.has(capture.id));
  }, [addChapterCaptures.data, album?.items]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 150, tolerance: 5 },
    }),
  );

  if (albumQuery.isPending) {
    return <PageSkeleton />;
  }

  if (albumQuery.isError || !album) {
    return <CenteredErrorMessage error={albumQuery.error} />;
  }

  const items = album.items;
  const years = formatYears(album.earliestYear, album.latestYear);
  const visibilityLabel = t(VISIBILITY_LABEL_KEYS[album.visibility]);
  const metadata = [
    t("captures.albums.narratedCount", { count: album.itemCount }),
    years,
    visibilityLabel,
  ]
    .filter((part): part is string => !!part)
    .join(" · ");
  const spoilerHint =
    album.minSpoilerThresholdMinutes != null
      ? t("captures.albums.spoilerFreeHint", {
          hours: Math.max(1, Math.round(album.minSpoilerThresholdMinutes / 60)),
        })
      : null;

  const shareAlbum = async () => {
    try {
      if (!navigator.clipboard) {
        notifications.show({
          color: "red",
          message: t("common.error"),
        });
        return;
      }
      await navigator.clipboard.writeText(
        profileUserId
          ? getCaptureAlbumShareUrl(profileUserId, albumId)
          : window.location.href,
      );
      notifications.show({ message: t("captures.common.linkCopied") });
    } catch {
      notifications.show({
        color: "red",
        message: t("common.error"),
      });
    }
  };

  const persistOrder = (nextItems: CaptureAlbumItemResponseDto[]) => {
    updateAlbum.mutate({
      albumId,
      update: {
        items: nextItems.map((item, position) => ({
          itemId: item.id,
          position,
        })),
      },
    });
  };

  const moveChapter = (itemId: string, delta: -1 | 1) => {
    if (updateAlbum.isPending) return;

    const index = items.findIndex((item) => item.id === itemId);
    const target = index + delta;
    if (index < 0 || target < 0 || target >= items.length) return;

    persistOrder(arrayMove(items, index, target));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    if (!isOwner || updateAlbum.isPending) return;

    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = items.findIndex((item) => item.id === active.id);
    const newIndex = items.findIndex((item) => item.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;

    persistOrder(arrayMove(items, oldIndex, newIndex));
  };

  const openChapterEditor = (item: CaptureAlbumItemResponseDto) => {
    setEditingItem(item);
    setChapterTitleDraft(item.chapterTitle ?? "");
    setNarrativeDraft(item.narrativeText ?? "");
  };

  const closeChapterEditor = () => {
    if (updateAlbum.isPending) return;
    setEditingItem(null);
  };

  const saveChapter = () => {
    if (!editingItem) return;

    updateAlbum.mutate(
      {
        albumId,
        update: {
          items: [
            {
              itemId: editingItem.id,
              chapterTitle: chapterTitleDraft.trim() || null,
              narrativeText: narrativeDraft.trim() || null,
            },
          ],
        },
      },
      {
        onSuccess: () => {
          notifications.show({ message: t("captures.albums.updated") });
          setEditingItem(null);
        },
      },
    );
  };

  const startIntroEditing = () => {
    setIntroDraft(album.intro ?? "");
    setIntroEditing(true);
  };

  const saveIntro = () => {
    updateAlbum.mutate(
      {
        albumId,
        update: { intro: introDraft.trim() || null },
      },
      {
        onSuccess: () => {
          notifications.show({ message: t("captures.albums.updated") });
          setIntroEditing(false);
        },
      },
    );
  };

  const openAddChapter = () => {
    setSelectedCaptureId(null);
    setNewChapterTitle("");
    setNewChapterNarrative("");
    setAddChapterOpened(true);
  };

  const closeAddChapter = () => {
    if (addItems.isPending) return;
    setAddChapterOpened(false);
  };

  const confirmAddChapter = () => {
    if (!selectedCaptureId) return;

    addItems.mutate(
      {
        albumId,
        items: {
          captureIds: [selectedCaptureId],
          chapterTitle: newChapterTitle.trim() || null,
          narrativeText: newChapterNarrative.trim() || null,
        },
      },
      {
        onSuccess: () => {
          notifications.show({ message: t("captures.albums.updated") });
          setAddChapterOpened(false);
        },
      },
    );
  };

  const confirmRemoveChapter = () => {
    if (!removingItem) return;

    removeItem.mutate(
      { albumId, itemId: removingItem.id },
      {
        onSuccess: () => {
          notifications.show({ message: t("captures.albums.updated") });
          setRemovingItem(null);
        },
      },
    );
  };

  const openChapter = (index: number) => {
    onOpenViewer(
      items.map((item) => item.capture),
      index,
      album.title,
    );
  };

  return (
    <div className={"flex w-full flex-col gap-6"}>
      <div className={"flex flex-col gap-3"}>
        <div
          className={"text-muted flex flex-wrap items-center gap-1.5 text-sm"}
        >
          <Link
            href={`/profile/${album.profileUserId}`}
            className={"text-muted hover:text-foreground transition-colors"}
          >
            ‹ {profile?.username ?? "…"}
          </Link>
          <span aria-hidden>/</span>
          {onBackToCaptures ? (
            <button
              type={"button"}
              onClick={onBackToCaptures}
              className={
                "text-muted hover:text-foreground cursor-pointer transition-colors"
              }
            >
              {t("captures.common.title")}
            </button>
          ) : (
            <Link
              href={`/profile/${album.profileUserId}/captures`}
              className={"text-muted hover:text-foreground transition-colors"}
            >
              {t("captures.common.title")}
            </Link>
          )}
          <span aria-hidden>/</span>
          <span className={"text-foreground"}>
            {t("captures.gallery.albumsTitle")}
          </span>
        </div>

        <div className={"flex flex-wrap items-start justify-between gap-3"}>
          <div className={"min-w-0"}>
            <h1 className={"m-0 text-2xl font-bold text-foreground"}>
              {album.title}
            </h1>
            <Text size={"sm"} className={"mt-1 text-muted"}>
              {metadata}
              {spoilerHint ? ` · ${spoilerHint}` : ""}
            </Text>
          </div>

          <Group gap={"xs"} wrap={"wrap"}>
            <Button
              variant={"default"}
              leftSection={<IconShare size={16} aria-hidden />}
              onClick={() => void shareAlbum()}
            >
              {t("captures.albums.shareAlbum")}
            </Button>
            {isOwner && (
              <Button
                color={"brand"}
                leftSection={<IconPlus size={16} aria-hidden />}
                onClick={openAddChapter}
              >
                {t("captures.albums.addCapture")}
              </Button>
            )}
          </Group>
        </div>
      </div>

      {(album.intro || isOwner) && (
        <Paper className={"rounded-md border border-line bg-paper-1 p-4"}>
          {introEditing ? (
            <Stack gap={"xs"}>
              <Textarea
                value={introDraft}
                maxLength={500}
                autosize
                minRows={2}
                maxRows={6}
                placeholder={t("captures.albums.introPlaceholder")}
                aria-label={t("captures.albums.introLabel")}
                onChange={(event) => setIntroDraft(event.currentTarget.value)}
              />
              <Group justify={"flex-end"} gap={"xs"}>
                <Button
                  variant={"default"}
                  size={"xs"}
                  onClick={() => setIntroEditing(false)}
                  disabled={updateAlbum.isPending}
                >
                  {t("captures.common.cancel")}
                </Button>
                <Button
                  color={"brand"}
                  size={"xs"}
                  onClick={saveIntro}
                  loading={updateAlbum.isPending}
                >
                  {t("captures.common.save")}
                </Button>
              </Group>
            </Stack>
          ) : (
            <Group align={"flex-start"} wrap={"nowrap"} gap={"sm"}>
              <div className={"flex min-w-0 flex-1 flex-col gap-0.5"}>
                <ContentTranslationSwap translation={introTranslation}>
                  <Text
                    component={"p"}
                    className={"m-0 text-base italic text-foreground"}
                  >
                    {introTranslation.content
                      ? `“${introTranslation.content}”`
                      : t("captures.albums.introLabel")}
                  </Text>
                </ContentTranslationSwap>
                <ContentTranslationToggle translation={introTranslation} />
              </div>
              {isOwner && (
                <ActionIcon
                  size={"sm"}
                  variant={"subtle"}
                  color={"gray"}
                  onClick={startIntroEditing}
                  aria-label={t("actions.edit")}
                  title={t("actions.edit")}
                >
                  <IconPencil size={14} aria-hidden />
                </ActionIcon>
              )}
            </Group>
          )}
        </Paper>
      )}

      {items.length === 0 ? (
        <div
          className={
            "flex flex-col items-center gap-3 rounded-md border border-dashed border-line px-6 py-10 text-center"
          }
        >
          <IconPhoto size={28} className={"text-muted"} aria-hidden />
          <Text className={"text-muted"}>
            {t("captures.albums.emptyChapters")}
          </Text>
          {isOwner && (
            <Button
              color={"brand"}
              variant={"light"}
              leftSection={<IconPlus size={16} aria-hidden />}
              onClick={openAddChapter}
            >
              {t("captures.albums.newChapter")}
            </Button>
          )}
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={items.map((item) => item.id)}
            strategy={rectSortingStrategy}
          >
            <div className={"grid grid-cols-1 gap-4 md:grid-cols-2"}>
              {items.map((item, index) => (
                <SortableChapterCard
                  key={item.id}
                  item={item}
                  index={index}
                  total={items.length}
                  isOwner={isOwner}
                  isEditing={editingItem?.id === item.id}
                  dragDisabled={updateAlbum.isPending}
                  isDragging={false}
                  onOpen={() => openChapter(index)}
                  onEdit={() => openChapterEditor(item)}
                  onRemove={() => setRemovingItem(item)}
                  onMove={(delta) => moveChapter(item.id, delta)}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      {isOwner && (
        <Paper className={"rounded-md border border-line bg-paper-2 p-4"}>
          <Group justify={"space-between"} wrap={"wrap"} gap={"sm"}>
            <Group gap={"xs"} wrap={"nowrap"} align={"flex-start"}>
              <IconBulb
                size={18}
                className={"text-brand-4 mt-0.5 shrink-0"}
                aria-hidden
              />
              <Text size={"sm"} className={"text-muted"}>
                {t("captures.albums.editorTip")}
              </Text>
            </Group>
            <Button
              variant={"light"}
              color={"brand"}
              leftSection={<IconPlus size={16} aria-hidden />}
              onClick={openAddChapter}
            >
              {t("captures.albums.newChapter")}
            </Button>
          </Group>
        </Paper>
      )}

      <Modal
        opened={editingItem !== null}
        onClose={closeChapterEditor}
        title={t("actions.edit")}
        centered
      >
        <Stack gap={"sm"}>
          <TextInput
            label={t("captures.albums.chapterTitleLabel")}
            placeholder={t("captures.albums.chapterTitlePlaceholder")}
            value={chapterTitleDraft}
            maxLength={120}
            onChange={(event) =>
              setChapterTitleDraft(event.currentTarget.value)
            }
          />
          <Textarea
            label={t("captures.albums.narrativeLabel")}
            placeholder={t("captures.albums.narrativePlaceholder")}
            value={narrativeDraft}
            maxLength={1000}
            autosize
            minRows={3}
            maxRows={8}
            onChange={(event) => setNarrativeDraft(event.currentTarget.value)}
          />
          <Group justify={"flex-end"} gap={"xs"} mt={"xs"}>
            <Button
              variant={"default"}
              onClick={closeChapterEditor}
              disabled={updateAlbum.isPending}
            >
              {t("captures.common.cancel")}
            </Button>
            <Button
              color={"brand"}
              onClick={saveChapter}
              loading={updateAlbum.isPending}
            >
              {t("captures.common.save")}
            </Button>
          </Group>
        </Stack>
      </Modal>

      <Modal
        opened={addChapterOpened}
        onClose={closeAddChapter}
        title={t("captures.albums.addCapture")}
        size={"xl"}
        centered
      >
        <Stack gap={"sm"}>
          {addChapterCaptures.isPending ? (
            <CenteredLoading message={t("captures.common.loading")} />
          ) : addChapterCaptures.isError ? (
            <CenteredErrorMessage error={addChapterCaptures.error} />
          ) : availableCaptures.length === 0 ? (
            <Text className={"py-4 text-center text-muted"}>
              {album?.items.length
                ? t("captures.albums.allCapturesInAlbum")
                : t("captures.edge.emptyTitle")}
            </Text>
          ) : (
            <div className={"grid grid-cols-2 gap-2 sm:grid-cols-3"}>
              {availableCaptures.map((capture) => (
                <CaptureTile
                  key={capture.id}
                  capture={capture}
                  selected={selectedCaptureId === capture.id}
                  onClick={() => setSelectedCaptureId(capture.id)}
                />
              ))}
            </div>
          )}

          {addChapterCaptures.hasNextPage && (
            <Button
              variant={"default"}
              onClick={() => void addChapterCaptures.fetchNextPage()}
              loading={addChapterCaptures.isFetchingNextPage}
            >
              {t("actions.showMore")}
            </Button>
          )}

          <TextInput
            label={t("captures.albums.chapterTitleLabel")}
            placeholder={t("captures.albums.chapterTitlePlaceholder")}
            value={newChapterTitle}
            maxLength={120}
            onChange={(event) => setNewChapterTitle(event.currentTarget.value)}
          />
          <Textarea
            label={t("captures.albums.narrativeLabel")}
            placeholder={t("captures.albums.narrativePlaceholder")}
            value={newChapterNarrative}
            maxLength={1000}
            autosize
            minRows={3}
            maxRows={8}
            onChange={(event) =>
              setNewChapterNarrative(event.currentTarget.value)
            }
          />

          <Group justify={"flex-end"} gap={"xs"} mt={"xs"}>
            <Button
              variant={"default"}
              onClick={closeAddChapter}
              disabled={addItems.isPending}
            >
              {t("captures.common.cancel")}
            </Button>
            <Button
              color={"brand"}
              onClick={confirmAddChapter}
              loading={addItems.isPending}
              disabled={!selectedCaptureId}
            >
              {t("captures.common.save")}
            </Button>
          </Group>
        </Stack>
      </Modal>

      <ActionConfirm
        opened={removingItem !== null}
        onClose={() => setRemovingItem(null)}
        title={t("actions.delete")}
        onConfirm={confirmRemoveChapter}
      />
    </div>
  );
}
