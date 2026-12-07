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
 * attribution footer (these are other people's captures). The bookmark in the
 * tile's top-right corner removes the capture from the list.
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
        onSaveToggle={onSaveToggle}
        showMeta={false}
        className={"rounded-none border-0"}
      />

      <div className={"flex min-w-0 items-center gap-2.5 p-2.5"}>
        <Link
          href={`/profile/${authorId}`}
          aria-label={authorName}
          className={"shrink-0"}
        >
          <UserAvatar
            userId={authorId}
            size={28}
            radius={"xl"}
            src={getCaptureImageUrl(capture.author?.avatarUrl)}
            name={authorName}
          />
        </Link>
        <div className={"flex min-w-0 flex-col"}>
          <Link
            href={`/profile/${authorId}`}
            className={
              "text-foreground truncate text-sm font-semibold hover:underline"
            }
          >
            {authorName}
          </Link>
          <span className={"text-muted truncate text-xs"}>{gameName}</span>
        </div>
      </div>
    </article>
  );
}
