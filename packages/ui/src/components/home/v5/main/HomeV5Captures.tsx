import { Fragment, useEffect, useState } from "react";
import { useTranslation } from "@repo/locales";
import type {
  CaptureFeedGroupDto,
  CaptureResponseDto,
} from "@repo/wrapper/server";
import { IconCloudUpload, IconEyeOff, IconPhoto } from "@tabler/icons-react";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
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
  V5SectionHeader,
  type V5Layout,
} from "../shared";
import classes from "./captures.module.css";
import {
  HomeV5CaptureFrame,
  pickHomeV5CaptureSide,
} from "./HomeV5CaptureFrame";
import {
  formatHomeV5CaptureMeta,
  packHomeV5CaptureBlocks,
  rotateHomeV5CaptureBlocks,
  type HomeV5CaptureBlock,
} from "./mainModel";
import { useHomeV5CaptureRotation } from "./useHomeV5CaptureRotation";

/** More than the mosaic draws, so the rest can take turns in it. */
const CAPTURES_LIMIT = 24;
/** Gap between one frame starting to move and the next, left to right. */
const SWAP_STAGGER_MS = 160;

function isPortraitCapture(group: CaptureFeedGroupDto) {
  const cover = group.captures[0];
  return !!cover && cover.height > cover.width;
}

export interface HomeV5CapturesProps {
  layout: V5Layout;
  /** Replaces the "community captures" heading. */
  title?: string;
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
  variant: "hero" | "small";
  hidden: boolean;
  onReveal: () => void;
  onOpen: () => void;
  className?: string;
}

/** Author thumbnail followed by the `@user · Game` line. */
function CaptureByline({
  group,
  className,
}: {
  group: CaptureFeedGroupDto;
  className?: string;
}) {
  const meta = formatHomeV5CaptureMeta(
    group.author.username,
    group.captures[0]?.game?.name ?? group.game?.name,
  );

  return (
    <div className={cn("flex w-full min-w-0 items-center gap-2", className)}>
      <UserAvatar
        userId={group.author.userId}
        size={20}
        radius={"xl"}
        src={getCaptureImageUrl(group.author.avatarUrl)}
        name={group.author.username}
        className={"shrink-0"}
      />
      <p className={"m-0 min-w-0 truncate"}>{meta}</p>
    </div>
  );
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
                <CaptureByline
                  group={group}
                  className={"text-[12px] text-media-muted"}
                />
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
              <div
                className={
                  "pointer-events-none absolute inset-x-[14px] bottom-[14px] text-[12px] font-medium leading-[1.42] text-media"
                }
              >
                <CaptureByline group={group} />
              </div>
            </>
          )}
        </>
      )}
    </article>
  );
}

/**
 * "Capturas da comunidade" (main column of every V5 screen, M1 section 8,
 * M2/M2b section 8, M3 section 7). Draws a mosaic arranged by
 * orientation, half as wide on mobile, whose frames all change every few
 * seconds to show the other captures. Hidden when there is no
 * public capture or the feed fails.
 */
export function HomeV5Captures({
  layout,
  title,
  onUpload,
  onOpenCapture,
}: HomeV5CapturesProps) {
  const { t } = useTranslation();
  const userId = useUserId();
  const signedIn = !!userId;
  const mobile = layout === "mobile";
  const feed = useCaptureFeed(DEFAULT_CAPTURE_FEED_CRITERIA, {
    limit: CAPTURES_LIMIT,
    fillFirstPage: true,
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
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  // The photos hold still while someone is looking at or acting on one.
  const step = useHomeV5CaptureRotation(
    hovered || focused || uploadOpened || viewer != null,
  );

  const reveal = (captureId: string) => {
    setRevealedIds((previous) => {
      const next = new Set(previous);
      next.add(captureId);
      return next;
    });
  };

  const groups = (feed.data?.pages.flatMap((page) => page.data) ?? []).slice(
    0,
    CAPTURES_LIMIT,
  );
  const groupById = new Map(groups.map((group) => [group.id, group]));
  const ids = [...groupById.keys()];
  const isPortraitId = (id: string) => isPortraitCapture(groupById.get(id)!);
  const packed = packHomeV5CaptureBlocks(ids, isPortraitId, mobile);
  const blocksAt = (turn: number) =>
    rotateHomeV5CaptureBlocks(packed, ids, isPortraitId, turn);
  const blocks = blocksAt(step);
  const previousBlocks = step > 0 ? blocksAt(step - 1) : blocks;

  // Loads the next photos ahead, so a swap never fades into an empty frame.
  const upcoming = blocksAt(step + 1)
    .flatMap((block) => {
      if (block.kind === "portrait") return [block.item];
      if (block.kind === "stack") return block.items;
      return [block.large, ...block.small];
    })
    .map((id) => {
      const cover = groupById.get(id)?.captures[0];
      return cover
        ? getCaptureImageUrl(cover.imageUrl || cover.storageKey)
        : undefined;
    })
    .join("\n");

  useEffect(() => {
    for (const source of upcoming.split("\n")) {
      if (source) new Image().src = source;
    }
  }, [upcoming]);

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
      ? [
          {
            label: t("home.v5.main.captures.upload"),
            onClick: handleUpload,
            button: "primary" as const,
            icon: <IconCloudUpload size={16} aria-hidden />,
          },
        ]
      : []),
    {
      label: t("home.v5.main.captures.viewGallery"),
      href: "/explore",
      button: "secondary" as const,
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

  const frameTiles = (tiles: string[], variant: CaptureTileProps["variant"]) =>
    tiles.map((id) => ({
      id,
      node: renderTile(
        groupById.get(id)!,
        variant,
        "min-h-0 min-w-0 flex-1 basis-0",
      ),
    }));

  let frameCount = 0;
  const renderFrame = (
    tiles: string[],
    previousTiles: string[],
    variant: CaptureTileProps["variant"],
    className: string,
  ) => (
    <HomeV5CaptureFrame
      tiles={frameTiles(tiles, variant)}
      previous={frameTiles(previousTiles, variant)}
      side={pickHomeV5CaptureSide(step, frameCount)}
      delayMs={frameCount++ * SWAP_STAGGER_MS}
      className={className}
    />
  );

  const columnTiles = (block: HomeV5CaptureBlock<string>) => {
    if (block.kind === "portrait") return [block.item];
    return block.kind === "stack" ? block.items : [];
  };

  return (
    <>
      <section
        aria-label={title ?? t("home.v5.main.captures.title")}
        data-slot="home-v5-captures"
        className={cn(
          "flex w-full flex-col overflow-hidden",
          V5_SECTION_CONTENT_GAP[layout],
        )}
      >
        <V5SectionHeader
          title={title ?? t("home.v5.main.captures.title")}
          layout={layout}
          actions={actions}
        />

        <div
          className={cn(
            "flex w-full gap-3",
            mobile ? "aspect-[7/6]" : "aspect-[7/3]",
          )}
          onPointerEnter={(event) => setHovered(event.pointerType === "mouse")}
          onPointerLeave={() => setHovered(false)}
          onFocus={(event) =>
            setFocused(event.target.matches(":focus-visible"))
          }
          onBlur={() => setFocused(false)}
        >
          {blocks.map((block, index) => {
            const previous = previousBlocks[index]!;
            const column = "min-w-0 flex-1 basis-0";

            // Frames are positional: the key stays as the photos change.
            const key = `block-${index}`;

            if (block.kind === "stack" && !block.split) {
              const before = columnTiles(previous);
              return (
                <div key={key} className={cn("flex flex-col gap-3", column)}>
                  {block.items.map((id, at) => (
                    <Fragment key={`tile-${at}`}>
                      {renderFrame(
                        [id],
                        [before[at]!],
                        "small",
                        "min-h-0 flex-1 basis-0",
                      )}
                    </Fragment>
                  ))}
                </div>
              );
            }

            if (block.kind !== "wide") {
              return (
                <Fragment key={key}>
                  {renderFrame(
                    columnTiles(block),
                    columnTiles(previous),
                    "small",
                    column,
                  )}
                </Fragment>
              );
            }

            const before = previous.kind === "wide" ? previous : block;
            return (
              <div
                key={key}
                className={"flex min-w-0 flex-[2_2_0%] flex-col gap-3"}
              >
                {renderFrame(
                  [block.large],
                  [before.large],
                  "hero",
                  "min-h-0 flex-[2_2_0%]",
                )}
                {block.small.length > 0 && (
                  <div className={"flex min-h-0 flex-1 basis-0 gap-3"}>
                    {block.small.map((id, at) => (
                      <Fragment key={`tile-${at}`}>
                        {renderFrame(
                          [id],
                          [before.small[at]!],
                          "small",
                          column,
                        )}
                      </Fragment>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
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
