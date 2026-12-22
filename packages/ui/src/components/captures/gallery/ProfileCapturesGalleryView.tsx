import { useEffect, useMemo, useState } from "react";
import dayjs from "dayjs";
import "dayjs/locale/pt-br";
import { useDebouncedValue } from "@mantine/hooks";
import {
  ActionIcon,
  Badge,
  Button,
  Group,
  Menu,
  Paper,
  Select,
  Text,
  TextInput,
  Tooltip,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import {
  IconAlbum,
  IconEye,
  IconEyeOff,
  IconGridDots,
  IconLayoutGrid,
  IconPhoto,
  IconPin,
  IconPlus,
  IconSearch,
  IconTrash,
  IconUpload,
  IconX,
} from "@tabler/icons-react";
import { useI18nContext, useTranslation } from "@repo/locales";
import type {
  BulkCaptureActionDto,
  CaptureAlbumSummaryDto,
  CaptureResponseDto,
} from "@repo/wrapper/server";
import { BulkCaptureActionDto as BulkCaptureAction } from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { SimpleInfiniteLoader } from "#@/components/feed/SimpleInfiniteLoader";
import { ActionConfirm } from "#@/components/general/ActionConfirm";
import { CenteredErrorMessage } from "#@/components/general/CenteredErrorMessage";
import { CenteredLoading } from "#@/components/general/CenteredLoading";
import { useUserProfile } from "#@/components/profile/hooks/useUserProfile";
import { cn, Link } from "#@/util";
import { CaptureCreateAlbumModal } from "../albums/CaptureCreateAlbumModal";
import { CaptureAddToAlbumModal } from "../albums/CaptureAddToAlbumModal";
import { CaptureUsageWarningModal } from "../warnings";
import { CaptureProcessingBanner } from "./CaptureProcessingBanner";
import { useBulkCaptureActionMutation } from "../hooks/useCaptureMutations";
import { CAPTURE_GALLERY_PAGE_SIZE } from "../hooks/captureQueryKeys";
import { useUserCaptureAlbums } from "../hooks/useUserCaptureAlbums";
import { useUserCaptures } from "../hooks/useUserCaptures";
import { useUserCapturesSummary } from "../hooks/useUserCapturesSummary";
import { CaptureEmptyState } from "../primitives/CaptureEdgeStates";
import { CaptureMomentChip } from "../primitives/CaptureMomentChip";
import { CapturePaletteStrip } from "../primitives/CapturePaletteStrip";
import { CaptureTile } from "../primitives/CaptureTile";
import {
  CAPTURE_MOMENTS,
  formatCompactCount,
  getCaptureImageUrl,
  type CaptureMomentFilter,
  type CaptureMomentValue,
  type CaptureSortValue,
} from "../util/captureConstants";
import { PageSkeleton } from "#@/components/general/PageSkeleton";

const VISIBILITY_LABEL_KEYS = {
  public: "captures.visibility.public",
  followers: "captures.visibility.followers",
  private: "captures.visibility.private",
} as const;

const SORT_VALUES: CaptureSortValue[] = ["newest", "most_liked", "oldest"];

/** Start fetching the next page roughly one viewport before the end of the grid. */
const GALLERY_PREFETCH_MARGIN = "0px 0px 100% 0px";

type BulkVisibility = "public" | "followers" | "private";

const BULK_VISIBILITY_ENUM = {
  public: BulkCaptureAction.visibility.PUBLIC,
  followers: BulkCaptureAction.visibility.FOLLOWERS,
  private: BulkCaptureAction.visibility.PRIVATE,
} as const;

function albumHref(userId: string, albumId: string): string {
  return `/profile/${userId}/captures/albums/${albumId}`;
}

function formatMonthLabel(monthKey: string, language: string): string {
  const locale = language.toLowerCase().startsWith("pt") ? "pt-br" : "en";
  const pattern = locale === "pt-br" ? "MMMM [de] YYYY" : "MMMM YYYY";
  const label = dayjs(`${monthKey}-01`).locale(locale).format(pattern);

  return label.charAt(0).toUpperCase() + label.slice(1);
}

function monthGamesLabel(items: CaptureResponseDto[]): string {
  const names = [
    ...new Set(
      items
        .map((capture) => capture.game?.name)
        .filter((name): name is string => !!name),
    ),
  ];

  return names.slice(0, 2).join(", ");
}

function albumYears(album: CaptureAlbumSummaryDto): string | null {
  if (album.earliestYear == null && album.latestYear == null) return null;
  if (album.earliestYear == null) return String(album.latestYear);
  if (album.latestYear == null || album.earliestYear === album.latestYear) {
    return String(album.earliestYear);
  }

  return `${album.earliestYear}–${album.latestYear}`;
}

function albumSubtitle(
  album: CaptureAlbumSummaryDto,
  countLabel: string,
): string {
  const detail = album.primaryGameName ?? albumYears(album);

  return [countLabel, detail].filter(Boolean).join(" · ");
}

interface CoverThumbProps {
  url?: string | null;
  name: string;
  className?: string;
  icon?: "photo" | "album";
}

function CoverThumb({ url, name, className, icon = "photo" }: CoverThumbProps) {
  const imageUrl = getCaptureImageUrl(url);
  const FallbackIcon = icon === "album" ? IconAlbum : IconPhoto;

  return (
    <span
      className={cn(
        "bg-paper-3 relative block shrink-0 overflow-hidden rounded",
        className,
      )}
    >
      {imageUrl ? (
        <img
          src={imageUrl}
          alt={name}
          loading={"lazy"}
          className={
            "pointer-events-none h-full w-full select-none object-cover"
          }
        />
      ) : (
        <span className={"text-muted grid h-full w-full place-items-center"}>
          <FallbackIcon size={14} aria-hidden />
        </span>
      )}
    </span>
  );
}

interface AlbumStackCardProps {
  album: CaptureAlbumSummaryDto;
  href: string;
  onOpen?: (albumId: string) => void;
}

function AlbumStackCard({ album, href, onOpen }: AlbumStackCardProps) {
  const { t } = useTranslation();
  const cover = album.coverImages.find(Boolean) ?? album.coverCapture?.imageUrl;
  const subtitle = albumSubtitle(
    album,
    t("captures.gallery.capturesCount", { count: album.itemCount }),
  );

  return (
    <Link
      href={href}
      onClick={(event) => {
        if (!onOpen) return;

        event.preventDefault();
        onOpen(album.id);
      }}
      className={"group flex min-w-0 flex-col gap-2 text-inherit no-underline"}
    >
      <div className={"relative pt-2"}>
        <span
          aria-hidden
          className={
            "absolute inset-x-3 top-0 h-3/4 rounded-md border border-line bg-paper-4"
          }
        />
        <span
          aria-hidden
          className={
            "absolute inset-x-1.5 top-1 h-[85%] rounded-md border border-line bg-paper-3"
          }
        />
        <CoverThumb
          url={cover}
          name={album.title}
          icon={"album"}
          className={"relative aspect-video w-full border border-line"}
        />
      </div>
      <div className={"min-w-0"}>
        <p
          className={
            "text-foreground m-0 truncate text-sm font-semibold transition-colors group-hover:text-brand-4"
          }
        >
          {album.title}
        </p>
        <p className={"text-muted m-0 truncate text-xs"}>{subtitle}</p>
      </div>
    </Link>
  );
}

interface SelectableCaptureTileProps {
  capture: CaptureResponseDto;
  isOwner: boolean;
  selected: boolean;
  onToggleSelect: (capture: CaptureResponseDto) => void;
  onOpen: (capture: CaptureResponseDto) => void;
  onPinToggle?: (capture: CaptureResponseDto) => void;
}

function SelectableCaptureTile({
  capture,
  isOwner,
  selected,
  onToggleSelect,
  onOpen,
  onPinToggle,
}: SelectableCaptureTileProps) {
  const { t } = useTranslation();

  // `isolate` keeps the select button's z-index inside the tile, so it can
  // never paint over page chrome such as the sticky bulk-action bar.
  return (
    <div className={"relative isolate"}>
      <CaptureTile
        capture={capture}
        isOwner={isOwner}
        selected={selected}
        onClick={onOpen}
        onPinToggle={onPinToggle}
      />

      {isOwner && (
        <button
          type={"button"}
          aria-pressed={selected}
          aria-label={t("captures.gallery.selectedCount")}
          onClick={(event) => {
            event.stopPropagation();
            onToggleSelect(capture);
          }}
          className={cn(
            "border-media/15 bg-media-scrim/80 text-media absolute bottom-2.5 right-2.5 z-40 grid h-7 w-7 place-items-center rounded-full border backdrop-blur-sm transition-colors",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus",
            selected
              ? "bg-brand text-on-brand border-transparent hover:bg-brand"
              : "hover:bg-media-scrim",
          )}
        >
          {selected ? (
            <IconX size={14} aria-hidden />
          ) : (
            <span
              aria-hidden
              className={"h-3 w-3 rounded-sm border border-current"}
            />
          )}
        </button>
      )}
    </div>
  );
}

export interface ProfileCapturesGalleryViewProps {
  userId: string;
  onOpenViewer: (
    captures: CaptureResponseDto[],
    initialIndex: number,
    contextTitle?: string,
  ) => void;
  onOpenUpload?: () => void;
  onOpenAlbum?: (albumId: string) => void;
  /**
   * Shows the `‹ username` link back to the profile. Turn it off where the
   * host already offers a way back (profile tab, mobile header).
   */
  withBackLink?: boolean;
}

/**
 * W2 · profile captures page: albums bento + "the eye of" insight card,
 * searchable/sortable filters, month-grouped gallery, owner multi-select bulk
 * bar and the narrated album entries.
 */
export function ProfileCapturesGalleryView({
  userId,
  onOpenViewer,
  onOpenUpload,
  onOpenAlbum,
  withBackLink = true,
}: ProfileCapturesGalleryViewProps) {
  const { t } = useTranslation();
  const { language } = useI18nContext();
  const ownUserId = useUserId();

  const profileQuery = useUserProfile(userId);
  const summaryQuery = useUserCapturesSummary(userId);
  const albumsQuery = useUserCaptureAlbums(userId);

  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 300);
  const [moment, setMoment] = useState<CaptureMomentFilter>("all");
  const [gameId, setGameId] = useState<number | null>(null);
  const [sort, setSort] = useState<CaptureSortValue>("newest");
  const [compact, setCompact] = useState(false);
  const [gamesExpanded, setGamesExpanded] = useState(false);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [addToAlbumOpened, setAddToAlbumOpened] = useState(false);
  const [createAlbumOpened, setCreateAlbumOpened] = useState(false);
  const [deleteOpened, setDeleteOpened] = useState(false);
  const [usageWarning, setUsageWarning] = useState<{
    action: "delete" | "private" | "followers";
  } | null>(null);

  const capturesQuery = useUserCaptures({
    userId,
    gameId,
    moment,
    search: debouncedSearch,
    sort,
    limit: CAPTURE_GALLERY_PAGE_SIZE,
  });

  const bulkMutation = useBulkCaptureActionMutation();

  const captures = useMemo(
    () => capturesQuery.data?.pages.flatMap((page) => page.data) ?? [],
    [capturesQuery.data],
  );

  const capturesKey = useMemo(
    () => captures.map((capture) => capture.id).join(","),
    [captures],
  );

  const selectedWithUsage = useMemo(
    () =>
      captures.filter(
        (capture) =>
          selectedIds.has(capture.id) &&
          ((capture.reviewUsages?.length ?? 0) > 0 ||
            (capture.postUsages?.length ?? 0) > 0),
      ),
    [captures, selectedIds],
  );

  // Mount the sentinel one frame after the tiles lay out so its first
  // measurement sees the real grid height instead of chaining pages early.
  const [preparedKey, setPreparedKey] = useState<string | null>(null);
  useEffect(() => {
    if (!capturesKey) return;
    const frame = requestAnimationFrame(() => setPreparedKey(capturesKey));
    return () => cancelAnimationFrame(frame);
  }, [capturesKey]);
  const loaderReady = !!capturesKey && preparedKey === capturesKey;
  // Read the next-page flags once: the JSX below narrows `capturesQuery` by
  // status, and the refetch-error flag only exists on the member that
  // narrowing removes.
  const {
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
  } = capturesQuery;

  const captureIndex = useMemo(
    () => new Map(captures.map((capture, index) => [capture.id, index])),
    [captures],
  );

  const momentCounts = useMemo(() => {
    const counts = new Map<CaptureMomentValue, number>();

    (summaryQuery.data?.topMoments ?? []).forEach((item) => {
      counts.set(item.moment as CaptureMomentValue, item.count);
    });

    return counts;
  }, [summaryQuery.data?.topMoments]);

  const monthGroups = useMemo(() => {
    const groups = new Map<string, CaptureResponseDto[]>();

    captures.forEach((capture) => {
      const key = dayjs(capture.capturedAt ?? capture.createdAt).format(
        "YYYY-MM",
      );
      const group = groups.get(key);

      if (group) {
        group.push(capture);
      } else {
        groups.set(key, [capture]);
      }
    });

    return [...groups.entries()].map(([key, items]) => ({
      key,
      items,
      label: formatMonthLabel(key, language),
      games: monthGamesLabel(items),
    }));
  }, [captures, language]);

  const isOwner = !!ownUserId && ownUserId === userId;
  const hasFilters =
    gameId !== null || moment !== "all" || debouncedSearch.trim().length > 0;

  if (profileQuery.isPending || summaryQuery.isPending) {
    return <PageSkeleton />;
  }

  if (profileQuery.isError || !profileQuery.data) {
    return <CenteredErrorMessage error={profileQuery.error} />;
  }

  if (summaryQuery.isError || !summaryQuery.data) {
    return <CenteredErrorMessage error={summaryQuery.error} />;
  }

  const profile = profileQuery.data;
  const summary = summaryQuery.data;
  const albums = albumsQuery.data ?? [];
  const sinceYear = summary.firstCaptureAt
    ? dayjs(summary.firstCaptureAt).year()
    : null;
  const games = summary.gamesBreakdown;
  const visibleGames = gamesExpanded ? games : games.slice(0, 8);
  const hiddenGames = Math.max(0, games.length - 8);
  const topMoments = summary.topMoments.slice(0, 3);
  const mostPhotographedGame = summary.mostPhotographedGame;
  const galleryContextTitle = t("captures.viewer.galleryOf", {
    username: profile.username,
  });

  const clearSelection = () => setSelectedIds(new Set());

  const toggleSelect = (capture: CaptureResponseDto) => {
    setSelectedIds((previous) => {
      const next = new Set(previous);

      if (next.has(capture.id)) {
        next.delete(capture.id);
      } else {
        next.add(capture.id);
      }

      return next;
    });
  };

  const toggleGroup = (ids: string[]) => {
    setSelectedIds((previous) => {
      const next = new Set(previous);
      const allSelected = ids.every((id) => next.has(id));

      ids.forEach((id) => {
        if (allSelected) {
          next.delete(id);
        } else {
          next.add(id);
        }
      });

      return next;
    });
  };

  const runBulk = (
    action: BulkCaptureActionDto["action"],
    extra?: Pick<BulkCaptureActionDto, "visibility" | "isSpoiler" | "albumId">,
  ) => {
    const captureIds = [...selectedIds];
    if (captureIds.length === 0) return;

    bulkMutation.mutate(
      { captureIds, action, ...extra },
      {
        onSuccess: (result) => {
          notifications.show({
            message: t("captures.gallery.bulkSuccess", {
              count: result.affectedCount,
            }),
          });
          clearSelection();
        },
      },
    );
  };

  const requestBulkDelete = () => {
    if (selectedWithUsage.length > 0) {
      setUsageWarning({ action: "delete" });
      return;
    }

    setDeleteOpened(true);
  };

  const requestBulkVisibility = (visibility: BulkVisibility) => {
    if (visibility !== "public" && selectedWithUsage.length > 0) {
      setUsageWarning({ action: visibility });
      return;
    }

    runBulk(BulkCaptureAction.action.SET_VISIBILITY, {
      visibility: BULK_VISIBILITY_ENUM[visibility],
    });
  };

  const confirmUsageWarning = () => {
    const warning = usageWarning;
    if (!warning) return;

    setUsageWarning(null);
    if (warning.action === "delete") {
      runBulk(BulkCaptureAction.action.DELETE);
      return;
    }

    runBulk(BulkCaptureAction.action.SET_VISIBILITY, {
      visibility: BULK_VISIBILITY_ENUM[warning.action],
    });
  };

  const pinCapture = (capture: CaptureResponseDto) => {
    if (bulkMutation.isPending) return;

    bulkMutation.mutate(
      {
        captureIds: [capture.id],
        action: BulkCaptureAction.action.PIN_TO_SHOWCASE,
      },
      {
        onSuccess: (result) => {
          notifications.show({
            message: t("captures.gallery.bulkSuccess", {
              count: result.affectedCount,
            }),
          });
        },
      },
    );
  };

  const selectGame = (nextGameId: number | null) => {
    setGameId(nextGameId);
    clearSelection();
  };

  const selectMoment = (nextMoment: CaptureMomentFilter) => {
    setMoment(nextMoment);
    clearSelection();
  };

  const scrollToAlbums = () => {
    document
      .getElementById("captures-albums-section")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const openAlbum = (albumId: string) => {
    onOpenAlbum?.(albumId);
  };

  return (
    <div className={"flex w-full flex-col gap-6"}>
      <div className={"flex flex-col gap-3"}>
        {withBackLink && (
          <Link
            href={`/profile/${userId}`}
            className={
              "text-muted hover:text-foreground w-fit text-sm transition-colors"
            }
          >
            ‹ {profile.username}
          </Link>
        )}

        <div className={"flex flex-wrap items-end justify-between gap-3"}>
          <div className={"min-w-0"}>
            <div className={"flex flex-wrap items-center gap-2"}>
              <h1 className={"m-0 text-2xl font-bold text-foreground"}>
                {t("captures.common.title")}
              </h1>
              <Badge color={"brand"} variant={"light"} size={"lg"}>
                {formatCompactCount(summary.totalCaptures, language)}
              </Badge>
            </div>
            <Text size={"sm"} className={"mt-1 text-muted"}>
              {t("captures.gallery.subtitle", {
                games: formatCompactCount(summary.totalGames, language),
                since: sinceYear != null ? String(sinceYear) : "—",
                showcase: formatCompactCount(summary.showcaseCount, language),
              })}
            </Text>
          </div>

          {isOwner && onOpenUpload && (
            <Button
              color={"brand"}
              leftSection={<IconUpload size={16} aria-hidden />}
              onClick={onOpenUpload}
            >
              {t("captures.common.upload")}
            </Button>
          )}
        </div>
      </div>

      {isOwner && <CaptureProcessingBanner />}

      <div
        className={
          "grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"
        }
      >
        <Paper
          className={
            "flex flex-col gap-4 rounded-md border border-line bg-paper-1 p-4"
          }
        >
          <Group justify={"space-between"} wrap={"nowrap"} gap={"xs"}>
            <Group gap={"xs"} wrap={"nowrap"}>
              <Text className={"font-semibold text-foreground"}>
                {t("captures.gallery.albumsTitle")}
              </Text>
              <Badge color={"gray"} variant={"light"} size={"sm"}>
                {albums.length}
              </Badge>
            </Group>

            {isOwner ? (
              <Button
                size={"compact-sm"}
                variant={"subtle"}
                color={"brand"}
                leftSection={<IconPlus size={14} aria-hidden />}
                onClick={() => setCreateAlbumOpened(true)}
              >
                {t("captures.gallery.newAlbum")}
              </Button>
            ) : albums.length > 0 ? (
              <Button
                size={"compact-sm"}
                variant={"subtle"}
                onClick={scrollToAlbums}
              >
                {t("captures.gallery.viewAlbums")}
              </Button>
            ) : null}
          </Group>

          {albums.length > 0 ? (
            <div className={"grid grid-cols-1 gap-3 sm:grid-cols-3"}>
              {albums.slice(0, 3).map((album) => (
                <AlbumStackCard
                  key={album.id}
                  album={album}
                  href={albumHref(userId, album.id)}
                  onOpen={onOpenAlbum}
                />
              ))}
            </div>
          ) : isOwner ? (
            <button
              type={"button"}
              onClick={() => setCreateAlbumOpened(true)}
              className={
                "flex items-center justify-center gap-2 rounded-sm border border-dashed border-line px-4 py-6 text-sm font-medium text-brand transition-colors hover:border-brand-4 hover:text-brand-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
              }
            >
              <IconPlus size={16} aria-hidden />
              {t("captures.gallery.newAlbum")}
            </button>
          ) : null}
        </Paper>

        <Paper
          className={
            "flex flex-col gap-4 rounded-md border border-line bg-paper-1 p-4"
          }
        >
          <div>
            <Text className={"font-semibold text-foreground"}>
              {t("captures.gallery.eyeOf", { username: profile.username })}
            </Text>
            <Text size={"xs"} className={"mt-0.5 text-muted"}>
              {t("captures.gallery.eyeSubtitle", {
                year: dayjs().year(),
              })}
            </Text>
          </div>

          <div className={"grid grid-cols-3 gap-2"}>
            <div>
              <p className={"m-0 text-xl font-bold text-foreground"}>
                {formatCompactCount(summary.totalCaptures, language)}
              </p>
              <p className={"m-0 text-xs text-muted"}>
                {t("captures.gallery.statCaptures")}
              </p>
            </div>
            <div>
              <p className={"m-0 text-xl font-bold text-foreground"}>
                {formatCompactCount(summary.totalGames, language)}
              </p>
              <p className={"m-0 text-xs text-muted"}>
                {t("captures.gallery.statGames")}
              </p>
            </div>
            <div>
              <p className={"m-0 text-xl font-bold text-foreground"}>
                {formatCompactCount(summary.totalLikes, language)}
              </p>
              <p className={"m-0 text-xs text-muted"}>
                {t("captures.gallery.statLikes")}
              </p>
            </div>
          </div>

          {summary.palette.length > 0 && (
            <div className={"flex flex-col gap-1.5"}>
              <Text size={"xs"} className={"text-muted"}>
                {t("captures.gallery.paletteTitle")}
              </Text>
              <CapturePaletteStrip colors={summary.palette} />
            </div>
          )}

          {topMoments.length > 0 && (
            <div className={"flex flex-col gap-1.5"}>
              <Text size={"xs"} className={"text-muted"}>
                {t("captures.gallery.favoriteMoments")}
              </Text>
              <Group gap={6} wrap={"wrap"}>
                {topMoments.map((item) => (
                  <CaptureMomentChip
                    key={item.moment}
                    moment={item.moment as CaptureMomentValue}
                    count={item.count}
                    locale={language}
                  />
                ))}
              </Group>
            </div>
          )}

          {mostPhotographedGame && (
            <div className={"flex items-center gap-2"}>
              <CoverThumb
                url={mostPhotographedGame.coverUrl}
                name={mostPhotographedGame.name}
                className={"h-14 w-10"}
                icon={"album"}
              />
              <div className={"min-w-0"}>
                <Text size={"xs"} className={"text-muted"}>
                  {t("captures.gallery.mostPhotographed")}
                </Text>
                <p
                  className={
                    "text-foreground m-0 truncate text-sm font-semibold"
                  }
                >
                  {mostPhotographedGame.name}
                  <span className={"text-muted font-normal"}>
                    {" · "}
                    {t("captures.gallery.capturesCount", {
                      count: mostPhotographedGame.count,
                    })}
                  </span>
                </p>
              </div>
            </div>
          )}
        </Paper>
      </div>

      <div
        className={"grid grid-cols-1 gap-6 lg:grid-cols-[240px_minmax(0,1fr)]"}
      >
        <div className={"flex flex-col gap-5"}>
          <TextInput
            size={"sm"}
            value={search}
            placeholder={t("captures.gallery.searchPlaceholder")}
            aria-label={t("captures.gallery.searchPlaceholder")}
            leftSection={<IconSearch size={16} aria-hidden />}
            onChange={(event) => setSearch(event.currentTarget.value)}
          />

          <div className={"flex flex-col gap-1.5"}>
            <Text
              size={"xs"}
              className={"font-semibold uppercase tracking-wide text-muted"}
            >
              {t("captures.gallery.gamesHeading", {
                count: summary.totalGames,
              })}
            </Text>

            <button
              type={"button"}
              onClick={() => selectGame(null)}
              aria-pressed={gameId === null}
              className={cn(
                "flex w-full items-center rounded-sm px-2 py-1.5 text-left text-sm transition-colors",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus",
                gameId === null
                  ? "bg-brand/15 font-semibold text-brand-4"
                  : "text-foreground hover:bg-paper-2",
              )}
            >
              {t("captures.gallery.allGames")}
            </button>

            {visibleGames.map((game) => {
              const active = gameId === game.gameId;

              return (
                <button
                  key={game.gameId}
                  type={"button"}
                  onClick={() => selectGame(game.gameId)}
                  aria-pressed={active}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-sm p-1.5 text-left transition-colors",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus",
                    active
                      ? "bg-brand/15 text-brand-4"
                      : "text-foreground hover:bg-paper-2",
                  )}
                >
                  <CoverThumb
                    url={game.coverUrl}
                    name={game.name}
                    className={"h-9 w-7"}
                    icon={"album"}
                  />
                  <span className={"min-w-0 flex-1 truncate text-sm"}>
                    {game.name}
                  </span>
                  <span className={"text-muted text-xs tabular-nums"}>
                    {formatCompactCount(game.count, language)}
                  </span>
                </button>
              );
            })}

            {games.length > 8 && (
              <button
                type={"button"}
                onClick={() => setGamesExpanded((value) => !value)}
                className={
                  "w-fit px-2 text-xs font-medium text-brand transition-colors hover:text-brand-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                }
              >
                {gamesExpanded
                  ? t("captures.gallery.showLess")
                  : t("captures.gallery.showMore", { count: hiddenGames })}
              </button>
            )}
          </div>

          <div
            id={"captures-albums-section"}
            className={"flex scroll-mt-24 flex-col gap-1.5"}
          >
            <Group justify={"space-between"} gap={"xs"}>
              <Text
                size={"xs"}
                className={"font-semibold uppercase tracking-wide text-muted"}
              >
                {t("captures.gallery.albumsHeading", {
                  count: albums.length,
                })}
              </Text>
            </Group>

            {albums.map((album) => (
              <Link
                key={album.id}
                href={albumHref(userId, album.id)}
                onClick={(event) => {
                  if (!onOpenAlbum) return;

                  event.preventDefault();
                  openAlbum(album.id);
                }}
                className={
                  "flex items-center gap-2 rounded-sm p-1.5 text-inherit no-underline transition-colors hover:bg-paper-2"
                }
              >
                <CoverThumb
                  url={
                    album.coverImages.find(Boolean) ??
                    album.coverCapture?.imageUrl
                  }
                  name={album.title}
                  className={"h-9 w-14"}
                  icon={"album"}
                />
                <span
                  className={"text-foreground min-w-0 flex-1 truncate text-sm"}
                >
                  {album.title}
                </span>
                <span className={"text-muted text-xs tabular-nums"}>
                  {formatCompactCount(album.itemCount, language)}
                </span>
              </Link>
            ))}

            {albums.length === 0 && (
              <Text size={"xs"} className={"px-1.5 text-muted"}>
                {t("captures.albums.emptyChapters")}
              </Text>
            )}

            {isOwner && (
              <Button
                size={"compact-sm"}
                variant={"subtle"}
                color={"brand"}
                justify={"flex-start"}
                leftSection={<IconPlus size={14} aria-hidden />}
                onClick={() => setCreateAlbumOpened(true)}
              >
                {t("captures.gallery.newAlbum")}
              </Button>
            )}
          </div>
        </div>

        <div className={"flex min-w-0 flex-col gap-4"}>
          <div className={"flex flex-col gap-3"}>
            <div className={"flex items-center gap-1.5 overflow-x-auto pb-1"}>
              <CaptureMomentChip
                moment={"all"}
                active={moment === "all"}
                locale={language}
                onClick={selectMoment}
              />
              {CAPTURE_MOMENTS.map((captureMoment) => (
                <CaptureMomentChip
                  key={captureMoment}
                  moment={captureMoment}
                  active={moment === captureMoment}
                  count={momentCounts.get(captureMoment)}
                  locale={language}
                  onClick={selectMoment}
                />
              ))}
            </div>

            <div className={"flex flex-wrap items-center justify-end gap-2"}>
              <Group gap={4} className={"rounded-md border border-line p-0.5"}>
                <Tooltip label={t("library.display.densityComfortable")}>
                  <ActionIcon
                    size={"sm"}
                    variant={!compact ? "light" : "subtle"}
                    color={!compact ? "brand" : "gray"}
                    aria-label={t("library.display.densityComfortable")}
                    onClick={() => setCompact(false)}
                  >
                    <IconLayoutGrid size={16} aria-hidden />
                  </ActionIcon>
                </Tooltip>
                <Tooltip label={t("library.display.densityCompact")}>
                  <ActionIcon
                    size={"sm"}
                    variant={compact ? "light" : "subtle"}
                    color={compact ? "brand" : "gray"}
                    aria-label={t("library.display.densityCompact")}
                    onClick={() => setCompact(true)}
                  >
                    <IconGridDots size={16} aria-hidden />
                  </ActionIcon>
                </Tooltip>
              </Group>

              <Select
                size={"xs"}
                value={sort}
                allowDeselect={false}
                className={"w-40"}
                data={[
                  {
                    value: "newest",
                    label: t("captures.gallery.sortNewest"),
                  },
                  {
                    value: "most_liked",
                    label: t("captures.gallery.sortMostLiked"),
                  },
                  {
                    value: "oldest",
                    label: t("captures.gallery.sortOldest"),
                  },
                ]}
                onChange={(value) => {
                  if (SORT_VALUES.includes(value as CaptureSortValue)) {
                    setSort(value as CaptureSortValue);
                  }
                }}
              />
            </div>
          </div>

          {isOwner && selectedIds.size > 0 && (
            <Paper
              className={
                // `--app-shell-header-height` keeps the bar below the fixed web
                // header while scrolling; on mobile it is unset and the 8px
                // offset applies (the content already starts below the toolbar).
                "border-brand/40 bg-paper-2 sticky top-[calc(var(--app-shell-header-height,0px)_+_8px)] z-30 flex flex-wrap items-center gap-2 rounded-md border p-2.5 shadow-lg"
              }
            >
              <ActionIcon
                size={"sm"}
                variant={"subtle"}
                color={"gray"}
                onClick={clearSelection}
                aria-label={t("actions.clear")}
                title={t("actions.clear")}
              >
                <IconX size={14} aria-hidden />
              </ActionIcon>

              <Badge color={"brand"} variant={"filled"} size={"lg"}>
                {selectedIds.size} {t("captures.gallery.selectedCount")}
              </Badge>

              <Button
                size={"xs"}
                variant={"default"}
                leftSection={<IconAlbum size={14} aria-hidden />}
                onClick={() => setAddToAlbumOpened(true)}
                disabled={bulkMutation.isPending}
              >
                {t("captures.gallery.bulkAddToAlbum")}
              </Button>

              <Button
                size={"xs"}
                variant={"default"}
                leftSection={<IconPin size={14} aria-hidden />}
                onClick={() =>
                  runBulk(BulkCaptureAction.action.PIN_TO_SHOWCASE)
                }
                loading={bulkMutation.isPending}
              >
                {t("captures.gallery.bulkPinShowcase")}
              </Button>

              <Button
                size={"xs"}
                variant={"default"}
                leftSection={<IconEyeOff size={14} aria-hidden />}
                onClick={() => runBulk(BulkCaptureAction.action.MARK_SPOILER)}
                disabled={bulkMutation.isPending}
              >
                {t("captures.gallery.bulkMarkSpoiler")}
              </Button>

              <Menu position={"bottom-start"} withinPortal>
                <Menu.Target>
                  <Button
                    size={"xs"}
                    variant={"default"}
                    leftSection={<IconEye size={14} aria-hidden />}
                    disabled={bulkMutation.isPending}
                  >
                    {t("captures.gallery.bulkVisibility")}
                  </Button>
                </Menu.Target>
                <Menu.Dropdown>
                  {(Object.keys(VISIBILITY_LABEL_KEYS) as BulkVisibility[]).map(
                    (visibility) => (
                      <Menu.Item
                        key={visibility}
                        onClick={() => requestBulkVisibility(visibility)}
                      >
                        {t(VISIBILITY_LABEL_KEYS[visibility])}
                      </Menu.Item>
                    ),
                  )}
                </Menu.Dropdown>
              </Menu>

              <Button
                size={"xs"}
                variant={"subtle"}
                leftSection={<IconTrash size={14} aria-hidden />}
                classNames={{
                  label: "text-status-danger-text",
                  section: "text-status-danger-text",
                }}
                onClick={requestBulkDelete}
                disabled={bulkMutation.isPending}
              >
                {t("captures.gallery.bulkDelete")}
              </Button>
            </Paper>
          )}

          {capturesQuery.isPending ? (
            <CenteredLoading message={t("captures.common.loading")} />
          ) : capturesQuery.isError ? (
            <CenteredErrorMessage error={capturesQuery.error} />
          ) : captures.length === 0 ? (
            hasFilters ? (
              <Paper
                className={
                  "rounded-md border border-dashed border-line px-6 py-10 text-center"
                }
              >
                <Text className={"text-muted"}>{t("common.noResults")}</Text>
              </Paper>
            ) : (
              <CaptureEmptyState
                isOwner={isOwner}
                username={profile.username}
                onUpload={onOpenUpload}
              />
            )
          ) : (
            <div className={"flex flex-col gap-6"}>
              {monthGroups.map((group) => {
                const ids = group.items.map((capture) => capture.id);
                const allSelected = ids.every((id) => selectedIds.has(id));

                return (
                  <section key={group.key} className={"flex flex-col gap-3"}>
                    <div
                      className={
                        "flex flex-wrap items-center justify-between gap-2"
                      }
                    >
                      <Text size={"sm"} className={"text-foreground"}>
                        <span className={"font-semibold"}>{group.label}</span>
                        <span className={"text-muted"}>
                          {" · "}
                          {t("captures.gallery.capturesCount", {
                            count: group.items.length,
                          })}
                          {group.games ? ` · ${group.games}` : ""}
                        </span>
                      </Text>

                      {isOwner && (
                        <button
                          type={"button"}
                          onClick={() => toggleGroup(ids)}
                          className={
                            "text-xs font-medium text-brand transition-colors hover:text-brand-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                          }
                        >
                          {allSelected
                            ? t("captures.gallery.deselectGroup")
                            : t("captures.gallery.selectGroup")}
                        </button>
                      )}
                    </div>

                    <div
                      className={cn(
                        "grid gap-3",
                        compact
                          ? "grid-cols-2 sm:grid-cols-3 xl:grid-cols-4"
                          : "grid-cols-1 sm:grid-cols-2 xl:grid-cols-3",
                      )}
                    >
                      {group.items.map((capture) => (
                        <SelectableCaptureTile
                          key={capture.id}
                          capture={capture}
                          isOwner={isOwner}
                          selected={selectedIds.has(capture.id)}
                          onToggleSelect={toggleSelect}
                          onPinToggle={isOwner ? pinCapture : undefined}
                          onOpen={() =>
                            onOpenViewer(
                              captures,
                              captureIndex.get(capture.id) ?? 0,
                              galleryContextTitle,
                            )
                          }
                        />
                      ))}
                    </div>
                  </section>
                );
              })}

              {isFetchNextPageError ? (
                <div className={"flex justify-center"}>
                  <Button
                    variant={"default"}
                    onClick={() => void fetchNextPage()}
                    loading={isFetchingNextPage}
                  >
                    {t("actions.retry")}
                  </Button>
                </div>
              ) : (
                loaderReady &&
                (hasNextPage || isFetchingNextPage) && (
                  <SimpleInfiniteLoader
                    key={capturesKey}
                    rootMargin={GALLERY_PREFETCH_MARGIN}
                    hasNextPage={Boolean(hasNextPage)}
                    isFetching={isFetchingNextPage}
                    fetchNextPage={async () => {
                      if (isFetchingNextPage) return;
                      await fetchNextPage();
                    }}
                  />
                )
              )}
            </div>
          )}
        </div>
      </div>

      {isOwner && (
        <CaptureAddToAlbumModal
          opened={addToAlbumOpened}
          onClose={() => setAddToAlbumOpened(false)}
          userId={userId}
          captureIds={[...selectedIds]}
          onAdded={clearSelection}
        />
      )}

      <CaptureCreateAlbumModal
        opened={createAlbumOpened}
        onClose={() => setCreateAlbumOpened(false)}
      />

      <ActionConfirm
        opened={deleteOpened}
        onClose={() => setDeleteOpened(false)}
        title={t("captures.gallery.bulkDelete")}
        onConfirm={() => runBulk(BulkCaptureAction.action.DELETE)}
      />

      <CaptureUsageWarningModal
        opened={usageWarning !== null}
        onClose={() => setUsageWarning(null)}
        action={usageWarning?.action ?? "delete"}
        bulk
        captures={selectedWithUsage}
        onConfirm={confirmUsageWarning}
        loading={bulkMutation.isPending}
      />
    </div>
  );
}
