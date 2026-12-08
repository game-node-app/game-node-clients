import { useMemo, useState } from "react";
import { Button, Skeleton, Text } from "@mantine/core";
import {
  IconArrowRight,
  IconCloudUpload,
  IconEyeOff,
  IconHeart,
  IconMessageCircle,
  IconPhoto,
  IconPhotoScan,
} from "@tabler/icons-react";
import { useI18nContext, useTranslation } from "@repo/locales";
import {
  FindTranslationsRequestDto,
  type CaptureFeedGroupDto,
  type CaptureResponseDto,
} from "@repo/wrapper/server";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { useContentTranslation } from "#@/components/translation/hooks/useContentTranslation";
import {
  ContentTranslationSwap,
  ContentTranslationToggle,
} from "#@/components/translation/view/ContentTranslationToggle";
import { cn, Link } from "#@/util";
import { useCaptureFeed } from "../hooks/useCaptureFeed";
import {
  DEFAULT_CAPTURE_FEED_CRITERIA,
  formatCompactCount,
  getCaptureImageUrl,
} from "../util/captureConstants";

const HOME_SHOWCASE_LIMIT = 5;

export interface HomeCapturesShowcaseProps {
  onOpenViewer: (
    captures: CaptureResponseDto[],
    initialIndex: number,
    contextTitle?: string,
  ) => void;
  onOpenUpload?: () => void;
}

interface MosaicTileProps {
  group: CaptureFeedGroupDto;
  featured?: boolean;
  revealed: boolean;
  onReveal: (captureId: string) => void;
  onOpenViewer: HomeCapturesShowcaseProps["onOpenViewer"];
  className?: string;
}

function HomeCapturesSkeleton() {
  return (
    <div
      className={"grid grid-cols-2 gap-3 lg:grid-cols-4 lg:grid-rows-2"}
      aria-busy="true"
    >
      <Skeleton
        className={
          "col-span-2 aspect-[16/10] rounded-md lg:row-span-2 lg:aspect-auto lg:min-h-[340px]"
        }
      />
      {[0, 1, 2, 3].map((index) => (
        <Skeleton key={index} className={"aspect-video rounded-md"} />
      ))}
    </div>
  );
}

function HomeCaptureMosaicTile({
  group,
  featured = false,
  revealed,
  onReveal,
  onOpenViewer,
  className,
}: MosaicTileProps) {
  const { t } = useTranslation();
  const { language } = useI18nContext();

  const cover = group.captures[0];
  const captionTranslation = useContentTranslation({
    sourceType: FindTranslationsRequestDto.sourceType.CAPTURE_CAPTION,
    sourceId: cover?.id,
    content: cover?.caption,
    authorId: cover?.profileUserId,
    // Only the featured tile draws the caption over the image.
    enabled: featured,
  });
  if (!cover) return null;

  const mediaCount = group.captures.length;
  const gameName =
    cover.game?.name ?? group.game?.name ?? t("captures.common.unknownGame");
  const imageSource = getCaptureImageUrl(cover.imageUrl || cover.storageKey);
  const originalCaption = cover.caption?.trim() || null;
  const caption = captionTranslation.content?.trim() || null;
  const spoilerHidden = cover.viewerShouldBlur && !revealed;
  const contextTitle = t("captures.viewer.galleryOf", {
    username: group.author.username,
  });

  return (
    <article
      className={cn(
        "group/mosaic bg-paper-3 border-line hover:border-line-strong relative isolate overflow-hidden rounded-md border transition-colors",
        className,
      )}
      data-slot="home-capture-mosaic-tile"
    >
      {imageSource ? (
        <div
          className={cn(
            "absolute inset-0 transition-[filter,transform] duration-300 ease-out motion-reduce:transition-none",
            spoilerHidden
              ? "scale-110 blur-xl"
              : "group-hover/mosaic:scale-[1.02] motion-reduce:group-hover/mosaic:scale-100",
          )}
        >
          <img
            src={imageSource}
            alt={originalCaption ?? gameName}
            loading={"lazy"}
            decoding={"async"}
            className={"h-full w-full object-cover"}
          />
        </div>
      ) : (
        <div
          className={
            "bg-paper-3 text-muted absolute inset-0 grid place-items-center"
          }
        >
          <IconPhoto size={28} stroke={1.5} aria-hidden />
        </div>
      )}

      {spoilerHidden ? (
        <button
          type={"button"}
          onClick={() => onReveal(cover.id)}
          className={
            "bg-paper-2/85 text-foreground focus-visible:ring-focus absolute inset-0 z-20 flex cursor-pointer flex-col items-center justify-center gap-1 px-4 text-center backdrop-blur-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset"
          }
        >
          <IconEyeOff size={20} className={"text-muted"} aria-hidden />
          <span
            className={cn(
              "font-semibold leading-snug",
              featured ? "text-sm" : "line-clamp-1 text-xs",
            )}
          >
            {t("captures.feed.spoilerTitle", { game: gameName })}
          </span>
          <span className={"text-muted text-xs"}>
            {t("captures.viewer.spoilerClickReveal")}
          </span>
        </button>
      ) : (
        <>
          <button
            type={"button"}
            onClick={() => onOpenViewer(group.captures, 0, contextTitle)}
            aria-label={`${gameName} — ${group.author.username}`}
            className={
              "focus-visible:ring-focus absolute inset-0 z-10 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset"
            }
          />

          {mediaCount > 1 && (
            <span
              className={
                "bg-media-scrim/75 text-media media-ink pointer-events-none absolute right-2.5 top-2.5 z-20 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium tabular-nums backdrop-blur-sm"
              }
            >
              <IconPhoto size={12} aria-hidden />
              {mediaCount}
            </span>
          )}

          <div
            className={cn(
              "from-media-scrim/90 via-media-scrim/45 media-ink pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t to-transparent",
              featured ? "px-4 pb-3.5 pt-16" : "px-3 pb-2.5 pt-12",
            )}
          >
            {featured && caption ? (
              <>
                <ContentTranslationSwap translation={captionTranslation}>
                  <p
                    className={
                      "text-media m-0 line-clamp-1 text-base font-semibold leading-snug"
                    }
                  >
                    {caption}
                  </p>
                </ContentTranslationSwap>
                <ContentTranslationToggle
                  translation={captionTranslation}
                  tone="media"
                  className={"pointer-events-auto mt-1"}
                />
                <div
                  className={"mt-1.5 flex min-w-0 items-center gap-2 text-xs"}
                >
                  <UserAvatar
                    userId={group.author.userId}
                    size={20}
                    radius={"xl"}
                    src={getCaptureImageUrl(group.author.avatarUrl)}
                    name={group.author.username}
                  />
                  <span className={"text-media shrink-0 font-medium"}>
                    {group.author.username}
                  </span>
                  <span className={"text-media-muted truncate"}>
                    · {gameName}
                  </span>
                  <span
                    className={
                      "text-media-muted ml-auto inline-flex shrink-0 items-center gap-2.5 tabular-nums"
                    }
                  >
                    <span className={"inline-flex items-center gap-1"}>
                      <IconHeart size={12} aria-hidden />
                      {formatCompactCount(cover.likesCount, language)}
                    </span>
                    <span className={"inline-flex items-center gap-1"}>
                      <IconMessageCircle size={12} aria-hidden />
                      {formatCompactCount(cover.commentsCount, language)}
                    </span>
                  </span>
                </div>
              </>
            ) : (
              <>
                <p
                  className={cn(
                    "text-media m-0 truncate font-semibold leading-tight",
                    featured ? "text-base" : "text-sm",
                  )}
                >
                  {gameName}
                </p>
                <div
                  className={
                    "text-media-muted mt-1 flex min-w-0 items-center gap-1.5 text-xs"
                  }
                >
                  <UserAvatar
                    userId={group.author.userId}
                    size={featured ? 20 : 16}
                    radius={"xl"}
                    src={getCaptureImageUrl(group.author.avatarUrl)}
                    name={group.author.username}
                  />
                  <span className={"truncate"}>{group.author.username}</span>
                  <span
                    className={
                      "ml-auto inline-flex shrink-0 items-center gap-2 tabular-nums"
                    }
                  >
                    <span className={"inline-flex items-center gap-1"}>
                      <IconHeart size={12} aria-hidden />
                      {formatCompactCount(cover.likesCount, language)}
                    </span>
                    {featured && (
                      <span className={"inline-flex items-center gap-1"}>
                        <IconMessageCircle size={12} aria-hidden />
                        {formatCompactCount(cover.commentsCount, language)}
                      </span>
                    )}
                  </span>
                </div>
              </>
            )}
          </div>
        </>
      )}
    </article>
  );
}

/**
 * Editorial captures strip for the web Home page: displays up to five recent
 * community capture groups in an asymmetric photographic mosaic (adapting
 * cleanly for 1–5 items), opens the viewer in place on click, and links to
 * `/captures` for the full feed.
 */
export function HomeCapturesShowcase({
  onOpenViewer,
  onOpenUpload,
}: HomeCapturesShowcaseProps) {
  const { t } = useTranslation();
  const feed = useCaptureFeed(DEFAULT_CAPTURE_FEED_CRITERIA, {
    limit: HOME_SHOWCASE_LIMIT,
  });
  const [revealedIds, setRevealedIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );

  const visibleGroups = useMemo(
    () =>
      (feed.data?.pages.flatMap((page) => page.data) ?? []).slice(
        0,
        HOME_SHOWCASE_LIMIT,
      ),
    [feed.data],
  );

  const handleReveal = (captureId: string) => {
    setRevealedIds((previous) => {
      const next = new Set(previous);
      next.add(captureId);
      return next;
    });
  };

  const renderTile = (
    group: CaptureFeedGroupDto,
    options: { featured?: boolean; className?: string } = {},
  ) => {
    const coverId = group.captures[0]?.id ?? "";
    return (
      <HomeCaptureMosaicTile
        key={group.id}
        group={group}
        featured={options.featured}
        revealed={revealedIds.has(coverId)}
        onReveal={handleReveal}
        onOpenViewer={onOpenViewer}
        className={options.className}
      />
    );
  };

  const renderGrid = () => {
    const count = visibleGroups.length;
    if (count === 1) {
      return (
        <div className={"grid grid-cols-1"}>
          {renderTile(visibleGroups[0]!, {
            featured: true,
            className: "aspect-[16/9] sm:aspect-[21/9] sm:max-h-[360px]",
          })}
        </div>
      );
    }

    if (count === 2) {
      return (
        <div className={"grid grid-cols-1 gap-3 sm:grid-cols-2"}>
          {visibleGroups.map((group) =>
            renderTile(group, { featured: true, className: "aspect-video" }),
          )}
        </div>
      );
    }

    if (count === 3) {
      return (
        <div className={"grid grid-cols-2 gap-3 md:grid-cols-[2fr_1fr]"}>
          {renderTile(visibleGroups[0]!, {
            featured: true,
            className:
              "col-span-2 aspect-[16/10] md:col-span-1 md:aspect-auto md:h-full md:min-h-[300px]",
          })}
          <div
            className={
              "col-span-2 grid grid-cols-2 gap-3 md:col-span-1 md:grid-cols-1"
            }
          >
            {visibleGroups
              .slice(1)
              .map((group) => renderTile(group, { className: "aspect-video" }))}
          </div>
        </div>
      );
    }

    if (count === 4) {
      return (
        <div className={"grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"}>
          {visibleGroups.map((group) =>
            renderTile(group, { className: "aspect-video" }),
          )}
        </div>
      );
    }

    return (
      <div className={"grid grid-cols-2 gap-3 lg:grid-cols-4 lg:grid-rows-2"}>
        {renderTile(visibleGroups[0]!, {
          featured: true,
          className:
            "col-span-2 aspect-[16/10] lg:row-span-2 lg:aspect-auto lg:min-h-[340px]",
        })}
        {visibleGroups
          .slice(1)
          .map((group) => renderTile(group, { className: "aspect-video" }))}
      </div>
    );
  };

  return (
    <section
      className={"flex w-full min-w-0 flex-col gap-3"}
      data-slot="home-captures-showcase"
    >
      <div className={"flex flex-wrap items-center justify-between gap-2"}>
        <Text
          component={"h2"}
          fw={600}
          className={"text-foreground text-base leading-tight sm:text-lg"}
        >
          {t("captures.feed.title")}
        </Text>
        <div className={"flex items-center gap-3"}>
          {onOpenUpload && visibleGroups.length > 0 && (
            <Button
              variant={"default"}
              size={"xs"}
              leftSection={<IconCloudUpload size={14} aria-hidden />}
              onClick={onOpenUpload}
            >
              {t("captures.common.uploadShort")}
            </Button>
          )}
          <Link
            href={"/captures"}
            className={
              "text-dimmed hover:text-foreground focus-visible:ring-focus inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2"
            }
          >
            {t("captures.feed.seeAll")}
            <IconArrowRight size={16} aria-hidden />
          </Link>
        </div>
      </div>

      {feed.isLoading ? (
        <HomeCapturesSkeleton />
      ) : feed.isError ? (
        <div
          className={
            "bg-paper-2 border-line flex flex-wrap items-center justify-between gap-3 rounded-md border px-4 py-4"
          }
        >
          <span className={"text-muted text-sm"}>{t("common.error")}</span>
          <Button
            variant={"default"}
            size={"xs"}
            onClick={() => feed.refetch()}
          >
            {t("actions.retry")}
          </Button>
        </div>
      ) : visibleGroups.length === 0 ? (
        <div
          className={
            "bg-paper-2 border-line flex flex-col items-start justify-between gap-4 rounded-md border px-5 py-5 sm:flex-row sm:items-center"
          }
        >
          <div className={"flex items-start gap-3.5"}>
            <span
              className={
                "bg-paper-3 border-line text-dimmed grid h-11 w-11 shrink-0 place-items-center rounded-[10px] border"
              }
            >
              <IconPhotoScan size={22} stroke={1.5} aria-hidden />
            </span>
            <div className={"min-w-0"}>
              <p
                className={
                  "text-foreground m-0 text-sm font-semibold leading-snug"
                }
              >
                {t("captures.edge.emptyTitle")}
              </p>
              <p
                className={
                  "text-muted m-0 mt-1 max-w-prose text-xs leading-relaxed sm:text-sm"
                }
              >
                {t("captures.edge.emptyDescription")}
              </p>
            </div>
          </div>
          {onOpenUpload ? (
            <Button
              color={"brand"}
              size={"sm"}
              className={"shrink-0"}
              leftSection={<IconCloudUpload size={16} aria-hidden />}
              onClick={onOpenUpload}
            >
              {t("captures.common.upload")}
            </Button>
          ) : (
            <Link href={"/captures"} className={"shrink-0"}>
              <Button
                component={"span"}
                variant={"default"}
                size={"sm"}
                rightSection={<IconArrowRight size={16} aria-hidden />}
              >
                {t("captures.feed.seeAll")}
              </Button>
            </Link>
          )}
        </div>
      ) : (
        renderGrid()
      )}
    </section>
  );
}
