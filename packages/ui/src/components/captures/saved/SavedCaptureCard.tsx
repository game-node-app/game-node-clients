import { IconBookmarkFilled } from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import type { CaptureResponseDto } from "@repo/wrapper/server";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { Link } from "#@/util";
import { CaptureTile } from "../primitives/CaptureTile";
import { getCaptureImageUrl } from "../util/captureConstants";

export interface SavedCaptureCardProps {
  capture: CaptureResponseDto;
  onOpen: (capture: CaptureResponseDto) => void;
  onSaveToggle: (capture: CaptureResponseDto) => void;
}

/**
 * Saved-grid card: the shared capture tile on top and an always-visible
 * attribution footer (these are other people's captures). The bookmark action
 * lives in the footer so the capture itself stays unobstructed.
 */
export function SavedCaptureCard({
  capture,
  onOpen,
  onSaveToggle,
}: SavedCaptureCardProps) {
  const { t } = useTranslation();

  const authorId = capture.author?.userId ?? capture.profileUserId;
  const authorName = capture.author?.username ?? capture.profileUserId;
  const gameName = capture.game?.name ?? t("captures.common.unknownGame");

  return (
    <article
      className={
        "bg-paper-2 border-line min-w-0 overflow-hidden rounded-md border"
      }
      data-slot="saved-capture-card"
    >
      <CaptureTile
        capture={capture}
        onClick={onOpen}
        showMeta={false}
        className={"rounded-none border-0"}
      />

      <div className={"flex min-w-0 items-center gap-2 p-2"}>
        <Link
          href={`/profile/${authorId}`}
          aria-label={authorName}
          className={"shrink-0"}
        >
          <UserAvatar
            userId={authorId}
            size={24}
            radius={"xl"}
            src={getCaptureImageUrl(capture.author?.avatarUrl)}
            name={authorName}
          />
        </Link>
        <div className={"flex min-w-0 flex-1 flex-col"}>
          <Link
            href={`/profile/${authorId}`}
            className={
              "text-foreground truncate text-[13px] font-semibold hover:underline"
            }
          >
            {authorName}
          </Link>
          <span className={"text-muted truncate text-[11px]"}>{gameName}</span>
        </div>
        <button
          type={"button"}
          aria-label={
            capture.isSavedByViewer
              ? t("captures.saved.unsave")
              : t("captures.saved.save")
          }
          aria-pressed={capture.isSavedByViewer}
          onClick={() => onSaveToggle(capture)}
          className={
            "bg-paper-3 text-foreground hover:bg-paper-4 border-line focus-visible:ring-focus inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2"
          }
        >
          <IconBookmarkFilled size={14} aria-hidden />
        </button>
      </div>
    </article>
  );
}
