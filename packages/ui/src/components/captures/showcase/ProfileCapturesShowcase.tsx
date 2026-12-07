import { useMemo } from "react";
import { ActionIcon, Button, Skeleton } from "@mantine/core";
import { IconCloudUpload, IconPencil } from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import type {
  CaptureResponseDto,
  ShowcaseSlotResponseDto,
} from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { CaptureMomentChip } from "../primitives/CaptureMomentChip";
import { CaptureEmptyState } from "../primitives/CaptureEdgeStates";
import { useCaptureShowcase } from "../hooks/useCaptureShowcase";
import { useUserCaptures } from "../hooks/useUserCaptures";
import { useUserCapturesSummary } from "../hooks/useUserCapturesSummary";
import {
  CAPTURE_MAX_SHOWCASE_SLOTS,
  type CaptureMomentFilter,
  type CaptureShowcaseLayoutValue,
} from "../util/captureConstants";
import { CaptureShowcaseGrid } from "./CaptureShowcaseGrid";

export interface ProfileCapturesShowcaseProps {
  userId: string;
  username?: string;
  onOpenViewer: (
    captures: CaptureResponseDto[],
    initialIndex: number,
    contextTitle?: string,
  ) => void;
  onOpenUpload?: () => void;
  onOpenEditor?: () => void;
  onViewAll: () => void;
}

function ShowcaseSkeleton() {
  return (
    <div className={"mt-3 flex flex-col gap-2.5"}>
      <div className={"grid grid-cols-2 gap-2.5 sm:grid-cols-4"}>
        <Skeleton
          className={
            "col-span-2 aspect-[16/10] rounded-md sm:row-span-2 sm:aspect-auto sm:min-h-[220px]"
          }
        />
        {[0, 1, 2, 3].map((index) => (
          <Skeleton key={index} className={"aspect-video rounded-md"} />
        ))}
      </div>
    </div>
  );
}

/**
 * Profile showcase section (W1 + M1): header with the slot count and owner
 * actions, the six layouts rendered through `CaptureShowcaseGrid`, a mobile
 * summary strip and the empty state. When no showcase is configured yet, the
 * pinned captures of the gallery are used as a fallback.
 */
export function ProfileCapturesShowcase({
  userId,
  username,
  onOpenViewer,
  onOpenUpload,
  onOpenEditor,
  onViewAll,
}: ProfileCapturesShowcaseProps) {
  const { t } = useTranslation();
  const isOwner = useUserId() === userId;
  const showcase = useCaptureShowcase(userId);
  const summary = useUserCapturesSummary(userId);

  const showcaseSlots = showcase.data?.slots ?? [];
  const hasShowcaseSlots = showcaseSlots.length > 0;

  const fallbackCaptures = useUserCaptures({
    userId,
    limit: CAPTURE_MAX_SHOWCASE_SLOTS,
    enabled: showcase.isSuccess && !hasShowcaseSlots,
  });

  const fallbackSlots = useMemo<ShowcaseSlotResponseDto[]>(() => {
    const captures = fallbackCaptures.data?.pages.flatMap((page) => page.data);
    if (!captures) return [];

    return captures
      .filter((capture) => capture.isPinnedInShowcase)
      .slice(0, CAPTURE_MAX_SHOWCASE_SLOTS)
      .map((capture, position) => ({
        position,
        capture,
        crop: capture.crop ?? null,
      }));
  }, [fallbackCaptures.data]);

  const slots = hasShowcaseSlots ? showcaseSlots : fallbackSlots;
  const layout =
    (showcase.data?.layout as unknown as CaptureShowcaseLayoutValue) ??
    "mosaic";
  const totalCaptures = summary.data?.totalCaptures ?? 0;
  const totalGames = summary.data?.totalGames ?? 0;
  const topMoment = summary.data?.topMoments[0];
  const viewAllCount = Math.max(totalCaptures, slots.length);

  const handleSlotClick = (index: number, _capture: CaptureResponseDto) => {
    onOpenViewer(
      slots.map((slot) => slot.capture),
      index,
      t("captures.viewer.showcaseOf", { username: username ?? "" }),
    );
  };

  const isLoading =
    (showcase.isLoading && !showcase.data) ||
    (!hasShowcaseSlots && fallbackCaptures.isLoading);

  return (
    <section
      className={"flex w-full min-w-0 flex-col"}
      data-slot="profile-captures-showcase"
    >
      <div className={"flex flex-wrap items-end justify-between gap-2"}>
        <div className={"flex items-baseline gap-2"}>
          <h2
            className={
              "text-foreground m-0 text-lg font-semibold leading-tight"
            }
          >
            {t("captures.showcase.title")}
          </h2>
          <span className={"text-muted text-xs tabular-nums"}>
            {!isLoading &&
              t("captures.showcase.slotsCount", {
                used: slots.length,
                total: CAPTURE_MAX_SHOWCASE_SLOTS,
              })}
          </span>
        </div>
        <div className={"flex items-center gap-1.5"}>
          {isOwner && onOpenUpload && (
            <Button
              className={"hidden sm:inline-flex"}
              color={"brand"}
              size={"xs"}
              leftSection={<IconCloudUpload size={14} />}
              onClick={onOpenUpload}
            >
              {t("captures.common.upload")}
            </Button>
          )}
          {isOwner && onOpenEditor && (
            <>
              <Button
                className={"hidden sm:inline-flex"}
                variant={"default"}
                size={"xs"}
                leftSection={<IconPencil size={14} />}
                onClick={onOpenEditor}
              >
                {t("captures.showcase.edit")}
              </Button>
              <ActionIcon
                className={"sm:hidden"}
                variant={"default"}
                size={"md"}
                aria-label={t("captures.showcase.edit")}
                onClick={onOpenEditor}
              >
                <IconPencil size={16} aria-hidden />
              </ActionIcon>
            </>
          )}
          <Button variant={"subtle"} size={"xs"} onClick={onViewAll}>
            <span className={"hidden sm:inline"}>
              {t("captures.showcase.viewAll", { count: viewAllCount })}
            </span>
            <span className={"sm:hidden"}>
              {t("captures.showcase.viewAllShort")}
            </span>
          </Button>
        </div>
      </div>

      {totalCaptures > 0 && (
        <div
          className={
            "border-line bg-paper-2 mt-3 flex items-center justify-between gap-3 rounded-md border px-3 py-2 sm:hidden"
          }
        >
          <div className={"min-w-0"}>
            <p className={"text-foreground m-0 truncate text-xs font-semibold"}>
              {t("captures.gallery.eyeOf", { username: username ?? "" })}
            </p>
            <p className={"text-muted m-0 mt-0.5 text-xs tabular-nums"}>
              {totalCaptures} {t("captures.gallery.statCaptures")} ·{" "}
              {totalGames} {t("captures.gallery.statGames")}
            </p>
          </div>
          {topMoment && (
            <CaptureMomentChip
              moment={topMoment.moment as unknown as CaptureMomentFilter}
              count={topMoment.count}
              size={"xs"}
              className={"shrink-0"}
            />
          )}
        </div>
      )}

      {isLoading ? (
        <ShowcaseSkeleton />
      ) : slots.length > 0 ? (
        <div className={"mt-3"}>
          <CaptureShowcaseGrid
            layout={layout}
            slots={slots}
            heroCaptionOverride={showcase.data?.heroCaptionOverride}
            isOwner={isOwner}
            onSlotClick={handleSlotClick}
          />
        </div>
      ) : showcase.isError ? (
        <p className={"text-muted mt-3 text-sm"}>
          {t("profile.messages.fetchFailed")}
        </p>
      ) : (
        <CaptureEmptyState
          className={"mt-3"}
          isOwner={isOwner}
          username={username}
          onUpload={isOwner ? onOpenUpload : undefined}
        />
      )}
    </section>
  );
}
