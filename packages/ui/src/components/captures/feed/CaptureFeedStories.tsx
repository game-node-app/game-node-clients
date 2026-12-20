import { useEffect, useMemo, useRef, useState } from "react";
import { IconPhotoPlus, IconPlus } from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import type { CaptureFeedGroupDto } from "@repo/wrapper/server";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { Link } from "#@/util";
import { getCaptureImageUrl } from "../util/captureConstants";

/** Width of one item (`w-[68px]`) and the minimum gap between two of them. */
const ITEM_WIDTH = 68;
const MIN_GAP = 12;
const MAX_STORIES = 14;

export interface CaptureFeedStoriesProps {
  groups: CaptureFeedGroupDto[];
  viewerId?: string | null;
  /** When set, only these authors get a story (the Following tab). */
  allowedUserIds?: Set<string> | null;
  onOpenUpload?: () => void;
}

/**
 * Instagram-style strip under the feed tabs: the viewer's "+" entry (opens the
 * upload surface) followed by the authors that published most recently in the
 * active tab (Community: everyone; Following: only people the viewer follows).
 * Only the items that fit whole in the available width are rendered, spread
 * evenly, so the last avatar is never cut in half. Authors come from the
 * groups the feed already loaded, so it costs no request.
 */
export function CaptureFeedStories({
  groups,
  viewerId,
  allowedUserIds,
  onOpenUpload,
}: CaptureFeedStoriesProps) {
  const { t } = useTranslation();
  const containerRef = useRef<HTMLDivElement>(null);
  const [capacity, setCapacity] = useState(MAX_STORIES);

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;

    const measure = () => {
      const fit = Math.floor(
        (element.clientWidth + MIN_GAP) / (ITEM_WIDTH + MIN_GAP),
      );
      setCapacity(Math.max(fit, 1));
    };

    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const authors = useMemo(() => {
    const seen = new Set<string>();
    return groups
      .map((group) => group.author)
      .filter((author) => {
        if (seen.has(author.userId)) return false;
        if (allowedUserIds && !allowedUserIds.has(author.userId)) return false;
        seen.add(author.userId);
        return true;
      })
      .slice(0, MAX_STORIES);
  }, [groups, allowedUserIds]);

  const visibleAuthors = authors.slice(0, capacity - (onOpenUpload ? 1 : 0));

  if (authors.length === 0) return null;

  return (
    <div
      ref={containerRef}
      className={
        "flex w-full min-w-0 max-w-full items-start justify-between gap-3 overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      }
      data-slot="capture-feed-stories"
    >
      {onOpenUpload && (
        <button
          type={"button"}
          onClick={onOpenUpload}
          aria-label={t("captures.common.upload")}
          className={
            "focus-visible:ring-focus flex w-[68px] shrink-0 cursor-pointer flex-col items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2"
          }
        >
          <span className={"relative block"}>
            <span
              className={
                "border-line block rounded-full border-2 border-dashed p-0.5"
              }
            >
              {viewerId ? (
                <UserAvatar userId={viewerId} size={56} radius={"xl"} />
              ) : (
                <span
                  className={
                    "bg-paper-3 text-muted grid h-14 w-14 place-items-center rounded-full"
                  }
                >
                  <IconPhotoPlus size={22} aria-hidden />
                </span>
              )}
            </span>
            <span
              className={
                "bg-brand text-accent-contrast border-paper-1 absolute -bottom-0.5 -right-0.5 grid h-5 w-5 place-items-center rounded-full border-2"
              }
              aria-hidden
            >
              <IconPlus size={12} stroke={3} />
            </span>
          </span>
          <span className={"text-muted w-full truncate text-center text-xs"}>
            {t("captures.common.upload")}
          </span>
        </button>
      )}
      {visibleAuthors.map((author) => (
        <Link
          key={author.userId}
          href={`/profile/${author.userId}`}
          aria-label={author.username}
          className={"flex w-[68px] shrink-0 flex-col items-center gap-1.5"}
        >
          <span className={"border-brand block rounded-full border-2 p-0.5"}>
            <UserAvatar
              userId={author.userId}
              size={56}
              radius={"xl"}
              src={getCaptureImageUrl(author.avatarUrl)}
              name={author.username}
            />
          </span>
          <span
            className={"text-foreground w-full truncate text-center text-xs"}
          >
            {author.username}
          </span>
        </Link>
      ))}
    </div>
  );
}
