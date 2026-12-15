import { useState } from "react";
import { useTranslation } from "@repo/locales";
import type {
  CaptureFeedGroupDto,
  CaptureResponseDto,
} from "@repo/wrapper/server";
import { IconEyeOff, IconPhoto } from "@tabler/icons-react";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { CaptureUploadModal } from "#@/components/captures/upload/CaptureUploadModal";
import { useCaptureFeed } from "#@/components/captures/hooks/useCaptureFeed";
import { useSpoilerBlurPreference } from "#@/components/captures/hooks/useSpoilerBlurPreference";
import {
  DEFAULT_CAPTURE_FEED_CRITERIA,
  getCaptureImageUrl,
} from "#@/components/captures/util/captureConstants";
import { CaptureViewerModal } from "#@/components/captures/viewer/CaptureViewerModal";
import { cn } from "#@/util";
import {
  V5_SECTION_CONTENT_GAP,
  V5_WIDE_LIMITS,
  V5SectionHeader,
  useV5WideTier,
  type V5Layout,
} from "../shared";
import classes from "./captures.module.css";
import {
  chunkHomeV5CaptureColumns,
  formatHomeV5CaptureMeta,
} from "./mainModel";

const MOBILE_CAPTURES_LIMIT = 3;

export interface HomeV5CapturesProps {
  layout: V5Layout;
  /** Page-provided upload entry; without it the section opens the built-in upload modal. */
  onUpload?: () => void;
  /** Page-provided viewer entry; without it the section opens its own viewer. */
  onOpenCapture?: (
    captures: CaptureResponseDto[],
    initialIndex: number,
    contextTitle?: string,
  ) => void;
}

interface CaptureTileProps {
  group: CaptureFeedGroupDto;
  variant: "hero" | "small" | "mobile";
  hidden: boolean;
  onReveal: () => void;
  onOpen: () => void;
  className?: string;
}

function CaptureTile({
  group,
  variant,
  hidden,
  onReveal,
  onOpen,
  className,
}: CaptureTileProps) {
  const { t } = useTranslation();
  const cover = group.captures[0];
  if (!cover) return null;

  const gameName =
    cover.game?.name ?? group.game?.name ?? t("captures.common.unknownGame");
  const imageSource = getCaptureImageUrl(cover.imageUrl || cover.storageKey);
  const caption = cover.caption?.trim() || null;
  const meta = formatHomeV5CaptureMeta(
    group.author.username,
    cover.game?.name ?? group.game?.name,
  );

  return (
    <article
      className={cn(
        "group/capture relative isolate overflow-hidden rounded-xl bg-paper-3",
        className,
      )}
      data-slot="home-v5-capture-tile"
      data-variant={variant}
    >
      {imageSource ? (
        <div
          className={cn(
            "absolute inset-0 transition-[filter,transform] duration-300 ease-out motion-reduce:transition-none",
            hidden
              ? "scale-110 blur-xl"
              : "group-hover/capture:scale-[1.02] motion-reduce:group-hover/capture:scale-100",
          )}
        >
          <img
            src={imageSource}
            alt={caption ?? gameName}
            loading={"lazy"}
            decoding={"async"}
            className={"h-full w-full object-cover"}
          />
        </div>
      ) : (
        <div
          className={
            "absolute inset-0 grid place-items-center bg-paper-3 text-muted"
          }
        >
          <IconPhoto size={28} stroke={1.5} aria-hidden />
        </div>
      )}

      {hidden ? (
        <button
          type={"button"}
          onClick={onReveal}
          className={
            "absolute inset-0 z-20 flex cursor-pointer flex-col items-center justify-center gap-1 border-0 bg-paper-2/85 px-4 text-center text-foreground backdrop-blur-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-inset"
          }
        >
          <IconEyeOff size={20} className={"text-muted"} aria-hidden />
          <span className={"text-sm font-semibold leading-snug"}>
            {t("captures.feed.spoilerTitle", { game: gameName })}
          </span>
          <span className={"text-xs text-muted"}>
            {t("captures.viewer.spoilerClickReveal")}
          </span>
        </button>
      ) : (
        <>
          <button
            type={"button"}
            onClick={onOpen}
            aria-label={`${gameName} — ${group.author.username}`}
            className={
              "absolute inset-0 z-10 cursor-pointer border-0 bg-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-inset"
            }
          />

          {variant === "hero" && (
            <>
              <div
                aria-hidden
                className={cn(
                  "pointer-events-none absolute inset-x-0 bottom-0 h-[118px] bg-gradient-to-t from-media-scrim/[0.86] to-transparent",
                  classes.heroScrim,
                )}
              />
              <div
                className={
                  "pointer-events-none absolute inset-x-[18px] bottom-[18px] flex flex-col items-start gap-1 leading-[1.42]"
                }
              >
                {caption && (
                  <p
                    className={
                      "m-0 line-clamp-2 text-[14px] font-medium text-media"
                    }
                  >
                    {t("home.v5.main.captures.quote", { caption })}
                  </p>
                )}
                <p className={"m-0 truncate text-[12px] text-media-muted"}>
                  {meta}
                </p>
              </div>
            </>
          )}

          {variant === "small" && (
            <>
              <div
                aria-hidden
                className={cn(
                  "pointer-events-none absolute inset-x-0 bottom-0 h-[60px] bg-gradient-to-t from-media-scrim/[0.84] to-transparent",
                  classes.smallScrim,
                )}
              />
              <p
                className={
                  "pointer-events-none absolute inset-x-[14px] bottom-[14px] m-0 truncate text-[12px] font-medium leading-[1.42] text-media"
                }
              >
                {meta}
              </p>
            </>
          )}
        </>
      )}
    </article>
  );
}

/**
 * "Capturas da comunidade" (main column of every V5 screen, M1 section 8,
 * M2/M2b section 8, M3 section 7). Web draws one large capture plus columns of
 * two stacked small ones sized by the width tier; mobile draws a single card
 * with the byline below. Hidden when there is no public capture or the feed
 * fails.
 */
export function HomeV5Captures({
  layout,
  onUpload,
  onOpenCapture,
}: HomeV5CapturesProps) {
  const { t } = useTranslation();
  const userId = useUserId();
  const wideTier = useV5WideTier();
  const signedIn = !!userId;
  const mobile = layout === "mobile";
  const captureLimit = mobile
    ? MOBILE_CAPTURES_LIMIT
    : V5_WIDE_LIMITS[wideTier].captures;

  const feed = useCaptureFeed(DEFAULT_CAPTURE_FEED_CRITERIA, {
    limit: captureLimit,
  });
  const [noSpoilers] = useSpoilerBlurPreference(userId);
  const [revealedIds, setRevealedIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [uploadOpened, setUploadOpened] = useState(false);
  const [viewer, setViewer] = useState<{
    captures: CaptureResponseDto[];
    initialIndex: number;
    contextTitle?: string;
  } | null>(null);

  const reveal = (captureId: string) => {
    setRevealedIds((previous) => {
      const next = new Set(previous);
      next.add(captureId);
      return next;
    });
  };

  const groups = (feed.data?.pages.flatMap((page) => page.data) ?? []).slice(
    0,
    mobile ? 1 : captureLimit,
  );

  if (feed.isLoading || feed.isError || groups.length === 0) {
    return null;
  }

  const openGroup = (group: CaptureFeedGroupDto) => {
    const contextTitle = t("captures.viewer.galleryOf", {
      username: group.author.username,
    });
    if (onOpenCapture) {
      onOpenCapture(group.captures, 0, contextTitle);
      return;
    }

    setViewer({
      captures: group.captures,
      initialIndex: 0,
      contextTitle,
    });
  };

  const handleUpload = () => {
    if (onUpload) {
      onUpload();
      return;
    }

    setUploadOpened(true);
  };

  const actions = [
    ...(signedIn && !mobile
      ? [{ label: t("home.v5.main.captures.upload"), onClick: handleUpload }]
      : []),
    {
      label: t("home.v5.main.captures.viewGallery"),
      href: "/captures",
    },
  ];

  const renderTile = (
    group: CaptureFeedGroupDto,
    variant: CaptureTileProps["variant"],
    className?: string,
  ) => {
    const coverId = group.captures[0]?.id ?? "";

    return (
      <CaptureTile
        key={group.id}
        group={group}
        variant={variant}
        hidden={
          noSpoilers &&
          !!group.captures[0]?.viewerShouldBlur &&
          !revealedIds.has(coverId)
        }
        onReveal={() => reveal(coverId)}
        onOpen={() => openGroup(group)}
        className={className}
      />
    );
  };

  const hero = groups[0]!;
  const columns = chunkHomeV5CaptureColumns(groups.slice(1));

  return (
    <>
      <section
        aria-label={t("home.v5.main.captures.title")}
        data-slot="home-v5-captures"
        className={cn(
          "flex w-full flex-col overflow-hidden",
          V5_SECTION_CONTENT_GAP[layout],
        )}
      >
        <V5SectionHeader
          title={t("home.v5.main.captures.title")}
          layout={layout}
          actions={actions}
        />

        {mobile ? (
          <div className={"flex w-full flex-col gap-2.5"}>
            {renderTile(hero, "mobile", "h-[196px] w-full")}
            <p
              className={"m-0 truncate text-[12px] leading-[1.42] text-subtle"}
            >
              {formatHomeV5CaptureMeta(
                hero.author.username,
                hero.captures[0]?.game?.name ?? hero.game?.name,
              )}
            </p>
          </div>
        ) : (
          <div className={"flex h-[272px] w-full gap-3"}>
            {renderTile(hero, "hero", "h-full min-w-0 flex-1")}
            {columns.map((column) => (
              <div
                key={column[0]!.id}
                className={
                  "flex h-full min-h-0 w-[328px] shrink-0 flex-col gap-3"
                }
              >
                {column.map((group) =>
                  renderTile(group, "small", "min-h-0 flex-1"),
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <CaptureUploadModal
        opened={uploadOpened}
        onClose={() => setUploadOpened(false)}
      />
      <CaptureViewerModal
        opened={viewer != null}
        onClose={() => setViewer(null)}
        captures={viewer?.captures ?? []}
        initialIndex={viewer?.initialIndex}
        contextTitle={viewer?.contextTitle}
      />
    </>
  );
}
