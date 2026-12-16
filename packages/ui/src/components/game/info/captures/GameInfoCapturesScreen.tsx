import { useMemo, useState } from "react";
import { Menu, Switch, UnstyledButton } from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { useTranslation } from "@repo/locales";
import type { CaptureCropDto, CaptureResponseDto } from "@repo/wrapper/server";
import {
  IconAlertTriangle,
  IconCamera,
  IconChevronDown,
  IconEyeOff,
  IconPhotoScan,
} from "@tabler/icons-react";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { useRedirectToAuth } from "#@/components/auth/hooks/useRedirectToAuth";
import { CaptureCropEditorModal } from "#@/components/captures/crop/CaptureCropEditorModal";
import { useGameCapturesSummary } from "#@/components/captures/hooks/useGameCapturesSummary";
import { useInfiniteGameCaptures } from "#@/components/captures/hooks/useInfiniteGameCaptures";
import { useToggleCaptureLikeMutation } from "#@/components/captures/hooks/useCaptureMutations";
import { useSpoilerBlurPreference } from "#@/components/captures/hooks/useSpoilerBlurPreference";
import { getCaptureMomentLabelKey } from "#@/components/captures/primitives/CaptureMomentChip";
import { CaptureUploadModal } from "#@/components/captures/upload/CaptureUploadModal";
import {
  CAPTURE_MOMENTS,
  formatCapturePlaytimeHours,
  type CaptureGameSortValue,
  type CaptureMomentFilter,
} from "#@/components/captures/util/captureConstants";
import { CaptureViewerModal } from "#@/components/captures/viewer/CaptureViewerModal";
import { CenteredErrorMessage } from "#@/components/general/CenteredErrorMessage";
import { CenteredLoading } from "#@/components/general/CenteredLoading";
import { useOnMobilePlatform } from "#@/components/general/hooks/useOnMobilePlatform";
import { ListEmptyState } from "#@/components/general/ListEmptyState";
import { DEFAULT_GAME_INFO_VIEW_DTO } from "#@/components/game/info/GameInfoView";
import { useGame } from "#@/components/game/hooks/useGame";
import { useRouter, cn } from "#@/util";
import { GameInfoTabLayout } from "../layout/GameInfoTabLayout";
import { GameCaptureCard } from "./GameCaptureCard";
import {
  CAPTURE_SPOILER_SWITCH_STYLES,
  GameCapturesSidebar,
} from "./GameCapturesSidebar";

export interface GameInfoCapturesScreenProps {
  gameId: number;
}

interface CropRequest {
  imageUrl: string;
  initialCrop: CaptureCropDto | null;
  onConfirm: (crop: CaptureCropDto) => void;
}

type SortLabelKey =
  | "game.page.captures.sortTrending"
  | "game.page.captures.sortNewest"
  | "game.page.captures.sortMostLiked";

const SORT_OPTIONS: { value: CaptureGameSortValue; key: SortLabelKey }[] = [
  { value: "trending", key: "game.page.captures.sortTrending" },
  { value: "newest", key: "game.page.captures.sortNewest" },
  { value: "most_liked", key: "game.page.captures.sortMostLiked" },
];

function MomentPill({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "inline-flex h-9 shrink-0 items-center rounded-full px-3.5 text-[14px] whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus",
        active
          ? "bg-brand text-[var(--gn-brand-filled-text)] font-semibold"
          : "bg-nav-raised text-dimmed-2 hover:text-foreground font-medium",
      )}
    >
      {label}
    </button>
  );
}

function SortChip({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "inline-flex h-8 shrink-0 items-center rounded-sm px-6 text-[14px] font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus",
        active
          ? "bg-brand text-[var(--gn-brand-filled-text)]"
          : "bg-nav-raised text-foreground hover:bg-panel-rail",
      )}
    >
      {label}
    </button>
  );
}

/**
 * CAPTURES tab of the game page. Desktop pairs the community masonry with the
 * upload/no-spoilers/moment panels; mobile keeps the compact filters, a
 * two-column edge-to-edge masonry and the upload FAB. Captures are the same
 * DTOs the profile gallery uses, so the shared viewer, like mutation and
 * spoiler rules apply unchanged.
 */
export function GameInfoCapturesScreen({
  gameId,
}: GameInfoCapturesScreenProps) {
  const { t } = useTranslation();
  const viewerId = useUserId();
  const router = useRouter();
  const redirectToAuth = useRedirectToAuth();
  const onMobilePlatform = useOnMobilePlatform();
  // Tailwind `lg` (75em) is the breakpoint where the tab becomes two columns;
  // the side panels must appear with it, not earlier.
  const isDesktopLayout = useMediaQuery("(min-width: 75em)", true);

  const [moment, setMoment] = useState<CaptureMomentFilter>("all");
  const [sort, setSort] = useState<CaptureGameSortValue>("trending");
  const [noSpoilers, setNoSpoilers] = useSpoilerBlurPreference(viewerId);
  const [revealedIds, setRevealedIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [uploadOpened, setUploadOpened] = useState(false);
  const [cropRequest, setCropRequest] = useState<CropRequest | null>(null);

  const gameQuery = useGame(gameId, DEFAULT_GAME_INFO_VIEW_DTO);
  const summaryQuery = useGameCapturesSummary(gameId);
  const capturesQuery = useInfiniteGameCaptures({ gameId, moment, sort });
  const likeMutation = useToggleCaptureLikeMutation();

  const gameName = gameQuery.data?.name;
  const gameCoverUrl = gameQuery.data?.cover?.url ?? null;
  // Stable object: the upload queue uses it as a dependency of `addFiles`.
  const defaultGame = useMemo(
    () => ({
      id: gameId,
      name: gameName ?? t("captures.common.unknownGame"),
      coverUrl: gameCoverUrl,
    }),
    [gameId, gameName, gameCoverUrl, t],
  );
  const captures = capturesQuery.data?.pages.flatMap((page) => page.data) ?? [];
  // The "No spoilers" switch also applies inside the viewer: with it off the
  // same capture opens clear instead of asking for another reveal.
  const viewerCaptures = noSpoilers
    ? captures
    : captures.map((capture) =>
        capture.viewerShouldBlur
          ? { ...capture, viewerShouldBlur: false }
          : capture,
      );
  const summary = summaryQuery.data;
  const total = summary?.total ?? captures.length;
  const spoilerHiddenCount = summary?.spoilerHiddenCount ?? 0;
  const viewerHours = formatCapturePlaytimeHours(
    summary?.viewerPlaytimeMinutes,
  );

  const openUpload = () => {
    if (!viewerId) {
      void redirectToAuth();
      return;
    }

    setUploadOpened(true);
  };

  const openCapture = (capture: CaptureResponseDto) => {
    const index = captures.findIndex((entry) => entry.id === capture.id);

    setViewerIndex(index >= 0 ? index : 0);
  };

  const revealCapture = (capture: CaptureResponseDto) => {
    setRevealedIds((current) => {
      if (current.has(capture.id)) return current;

      const next = new Set(current);
      next.add(capture.id);
      return next;
    });
  };

  const toggleLike = (capture: CaptureResponseDto) => {
    likeMutation.mutate({
      captureId: capture.id,
      liked: !capture.isLikedByViewer,
    });
  };

  const hasCaptures = captures.length > 0;

  const main = (
    <div className="flex w-full min-w-0 flex-col gap-4">
      <div
        role="group"
        aria-label={t("game.page.captures.momentsLabel")}
        className="flex items-start gap-2 overflow-x-auto [scrollbar-width:none] lg:flex-wrap lg:overflow-visible [&::-webkit-scrollbar]:hidden"
      >
        <MomentPill
          label={t("captures.moments.all")}
          active={moment === "all"}
          onClick={() => setMoment("all")}
        />
        {CAPTURE_MOMENTS.map((value) => (
          <MomentPill
            key={value}
            label={t(getCaptureMomentLabelKey(value))}
            active={moment === value}
            onClick={() => setMoment(value)}
          />
        ))}
      </div>

      <div className="bg-paper-0 flex items-center gap-3 rounded-xl px-4 py-3 lg:hidden">
        <IconEyeOff size={20} className="text-dimmed-2 shrink-0" aria-hidden />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="text-foreground m-0 text-[14px] font-semibold">
            {t("game.page.captures.noSpoilersTitle")}
          </p>
          {viewerHours != null && (
            <p className="text-dimmed-2 m-0 text-[12px]">
              {t("game.page.captures.noSpoilersReached", {
                hours: viewerHours,
              })}
            </p>
          )}
        </div>
        <Switch
          color="brand"
          checked={noSpoilers}
          onChange={(event) => setNoSpoilers(event.currentTarget.checked)}
          aria-label={t("game.page.captures.noSpoilersTitle")}
          styles={CAPTURE_SPOILER_SWITCH_STYLES}
        />
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-baseline gap-1.5">
          <span className="text-foreground shrink-0 text-[15px] font-semibold">
            {t("game.page.captures.count", { count: total })}
          </span>
          {noSpoilers && spoilerHiddenCount > 0 && (
            <span className="text-dimmed-2 shrink-0 text-[13px]">
              <span className="hidden lg:inline">
                {t("game.page.captures.hiddenSpoilers", {
                  count: spoilerHiddenCount,
                })}
              </span>
              <span className="lg:hidden">
                {t("game.page.captures.hiddenSpoilersShort", {
                  count: spoilerHiddenCount,
                })}
              </span>
            </span>
          )}
        </div>

        <div
          role="group"
          aria-label={t("game.page.captures.sortMenuLabel")}
          className="hidden shrink-0 items-center gap-2 lg:flex"
        >
          {SORT_OPTIONS.map((option) => (
            <SortChip
              key={option.value}
              label={t(option.key)}
              active={option.value === sort}
              onClick={() => setSort(option.value)}
            />
          ))}
        </div>

        <Menu position="bottom-end" withinPortal>
          <Menu.Target>
            <UnstyledButton
              aria-label={t("game.page.captures.sortMenuLabel")}
              className="bg-nav-raised text-foreground inline-flex h-8 shrink-0 items-center gap-1 rounded-lg pr-2 pl-2.5 text-[14px] font-medium lg:hidden"
            >
              {t(
                SORT_OPTIONS.find((option) => option.value === sort)?.key ??
                  SORT_OPTIONS[0]!.key,
              )}
              <IconChevronDown size={16} aria-hidden />
            </UnstyledButton>
          </Menu.Target>
          <Menu.Dropdown className="border-line bg-paper-1">
            {SORT_OPTIONS.map((option) => (
              <Menu.Item
                key={option.value}
                onClick={() => setSort(option.value)}
                data-active={option.value === sort || undefined}
              >
                {t(option.key)}
              </Menu.Item>
            ))}
          </Menu.Dropdown>
        </Menu>
      </div>

      {hasCaptures ? (
        <div
          className="columns-2 gap-2 max-sm:-mx-4 max-sm:px-2 lg:columns-3 lg:gap-3"
          data-slot="game-captures-masonry"
        >
          {captures.map((capture) => (
            <div key={capture.id} className="mb-3 break-inside-avoid lg:mb-4">
              <GameCaptureCard
                capture={capture}
                blurSpoilers={noSpoilers}
                revealed={revealedIds.has(capture.id)}
                onReveal={revealCapture}
                onOpen={openCapture}
                onLikeToggle={toggleLike}
              />
            </div>
          ))}
        </div>
      ) : (
        <ListEmptyState
          icon={<IconPhotoScan size={28} stroke={1.5} />}
          title={t("game.page.captures.emptyTitle")}
          description={t("game.page.captures.emptyDescription")}
        />
      )}

      {capturesQuery.hasNextPage && (
        <div className="flex justify-center">
          <button
            type="button"
            disabled={capturesQuery.isFetchingNextPage}
            onClick={() => void capturesQuery.fetchNextPage()}
            className="bg-nav-raised text-foreground hover:bg-panel-rail inline-flex w-full items-center justify-center rounded-lg px-6 py-[13px] text-[14px] leading-4 font-semibold transition-colors disabled:cursor-wait disabled:opacity-70 lg:w-auto"
          >
            {t("game.page.captures.loadMore")}
          </button>
        </div>
      )}
    </div>
  );

  const side = isDesktopLayout ? (
    <GameCapturesSidebar
      gameName={gameName}
      viewerPlaytimeMinutes={summary?.viewerPlaytimeMinutes}
      noSpoilers={noSpoilers}
      onNoSpoilersChange={setNoSpoilers}
      topMoments={summary?.moments}
      onUpload={openUpload}
    />
  ) : undefined;

  if (capturesQuery.isPending && !capturesQuery.data) {
    return <CenteredLoading message={t("captures.common.loading")} />;
  }

  if (capturesQuery.isError && !capturesQuery.data) {
    return (
      <div className="flex w-full flex-col items-center gap-3 py-8">
        <CenteredErrorMessage error={capturesQuery.error} />
        <UnstyledButton
          onClick={() => void capturesQuery.refetch()}
          className="text-brand-5 inline-flex items-center gap-1.5 text-sm font-semibold"
        >
          <IconAlertTriangle size={16} aria-hidden />
          {t("actions.retry")}
        </UnstyledButton>
      </div>
    );
  }

  return (
    <>
      <GameInfoTabLayout main={main} side={side} />

      {/* The upload panel lives in the desktop side column, so narrow
          layouts (mobile web and the app) upload through this button. In the
          app it clears the bottom tab bar. */}
      <button
        type="button"
        onClick={openUpload}
        aria-label={t("game.page.captures.mobileFabLabel")}
        className={cn(
          "bg-brand text-brand-filled-text fixed right-4 z-40 grid h-14 w-14 place-items-center rounded-full shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus lg:hidden",
          onMobilePlatform
            ? "bottom-[calc(88px+env(safe-area-inset-bottom))]"
            : "bottom-[calc(24px+env(safe-area-inset-bottom))]",
        )}
      >
        <IconCamera size={24} aria-hidden />
      </button>

      <CaptureViewerModal
        opened={viewerIndex != null}
        onClose={() => setViewerIndex(null)}
        captures={viewerCaptures}
        initialIndex={viewerIndex ?? 0}
      />

      <CaptureUploadModal
        opened={uploadOpened}
        onClose={() => setUploadOpened(false)}
        variant={onMobilePlatform ? "mobile" : "auto"}
        defaultGame={defaultGame}
        onRequestCrop={(imageUrl, initialCrop, onConfirm) => {
          if (!imageUrl) return;

          setCropRequest({ imageUrl, initialCrop, onConfirm });
        }}
        onNavigateManageCaptures={() => {
          setUploadOpened(false);

          if (viewerId) {
            void router.push(`/profile/${viewerId}/captures`);
          }
        }}
        onNavigateSupporter={() => {
          setUploadOpened(false);
          void router.push("/preferences/supporter");
        }}
      />

      {cropRequest && (
        <CaptureCropEditorModal
          opened
          onClose={() => setCropRequest(null)}
          imageUrl={cropRequest.imageUrl}
          initialCrop={cropRequest.initialCrop}
          onConfirm={(crop) => {
            cropRequest.onConfirm(crop);
            setCropRequest(null);
          }}
        />
      )}
    </>
  );
}
