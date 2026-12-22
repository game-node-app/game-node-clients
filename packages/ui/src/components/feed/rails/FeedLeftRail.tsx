import { Skeleton } from "@mantine/core";
import { IconPhoto } from "@tabler/icons-react";
import { useI18nContext, useTranslation } from "@repo/locales";
import type { CaptureResponseDto } from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { useCaptureQuota } from "#@/components/captures/hooks/useCaptureQuota";
import { useUserCaptures } from "#@/components/captures/hooks/useUserCaptures";
import {
  formatCaptureBytes,
  getCaptureImageUrl,
} from "#@/components/captures/util/captureConstants";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { useUserProfile } from "#@/components/profile/hooks/useUserProfile";
import { Link } from "#@/util";
import { useFeedComposer } from "../composer/FeedComposerContext";

const LATEST_COUNT = 6;

export interface FeedLeftRailProps {
  onOpenViewer: (
    captures: CaptureResponseDto[],
    initialIndex: number,
    contextTitle?: string,
  ) => void;
}

/**
 * Signed-in left rail: mini profile, storage meter and the latest captures
 * with a "Post" action that prefills the post composer with that capture.
 */
export function FeedLeftRail({ onOpenViewer }: FeedLeftRailProps) {
  const { t } = useTranslation();
  const { language } = useI18nContext();
  const viewerId = useUserId();
  const { openPost } = useFeedComposer();
  const profile = useUserProfile(viewerId);
  const quota = useCaptureQuota();
  const latest = useUserCaptures({ userId: viewerId, limit: LATEST_COUNT });

  if (!viewerId) return null;

  const captures = latest.data?.pages.flatMap((page) => page.data) ?? [];
  const visible = captures.slice(0, LATEST_COUNT);
  const usedRatio =
    quota.data && quota.data.limitBytes > 0
      ? Math.min(quota.data.usedBytes / quota.data.limitBytes, 1)
      : 0;
  const username = profile.data?.username;
  const profileHref = `/profile/${viewerId}`;
  const capturesHref = `/profile/${viewerId}/captures`;
  const galleryTitle = t("captures.viewer.galleryOf", {
    username: username ?? "",
  });

  return (
    <div className={"flex flex-col gap-6"} data-slot="feed-left-rail">
      <div className={"flex flex-col gap-4"}>
        <Link href={profileHref} className={"flex items-center gap-3"}>
          <span
            className={
              "border-brand focus-within:ring-focus shrink-0 rounded-full border-2 p-1"
            }
          >
            <UserAvatar userId={viewerId} size={56} radius={"xl"} />
          </span>
          <span className={"min-w-0"}>
            {username ? (
              <span
                className={
                  "text-foreground block truncate text-base font-semibold"
                }
              >
                {username}
              </span>
            ) : profile.isLoading ? (
              <Skeleton height={14} width={110} radius={"xl"} />
            ) : null}
            {quota.data && (
              <span className={"text-muted mt-0.5 block text-xs"}>
                {quota.data.totalCaptures === 1
                  ? t("feed.rail.captureOne")
                  : t("feed.rail.captureMany", {
                      count: quota.data.totalCaptures,
                    })}
              </span>
            )}
          </span>
        </Link>

        {quota.data && (
          <div>
            <div
              className={"bg-paper-3 h-1.5 w-full overflow-hidden rounded-full"}
              role={"progressbar"}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(usedRatio * 100)}
            >
              <div
                className={"bg-brand h-full rounded-full"}
                style={{ width: `${usedRatio * 100}%` }}
              />
            </div>
            <p className={"text-muted m-0 mt-1.5 text-xs"}>
              {t("captures.feed.sidebarStorage", {
                used: formatCaptureBytes(quota.data.usedBytes, language),
                limit: formatCaptureBytes(quota.data.limitBytes, language),
              })}
            </p>
          </div>
        )}
      </div>

      <section>
        <div className={"mb-3 flex items-center justify-between gap-2"}>
          <h2 className={"text-muted m-0 text-sm font-semibold"}>
            {t("captures.feed.panelLatest")}
          </h2>
          <Link
            href={capturesHref}
            className={
              "text-muted hover:text-foreground focus-visible:ring-focus rounded-sm text-xs font-medium focus-visible:outline-none focus-visible:ring-2"
            }
          >
            {t("captures.feed.panelViewAll")}
          </Link>
        </div>

        {latest.isLoading ? (
          <div className={"grid grid-cols-3 gap-1.5"}>
            {Array.from({ length: LATEST_COUNT }, (_, index) => (
              <Skeleton key={index} className={"aspect-square"} radius={"md"} />
            ))}
          </div>
        ) : visible.length === 0 ? (
          <p className={"text-muted m-0 text-sm"}>
            {t("captures.feed.panelEmpty")}
          </p>
        ) : (
          <div className={"grid grid-cols-3 gap-1.5"}>
            {visible.map((capture, index) => {
              const source = getCaptureImageUrl(
                capture.imageUrl || capture.storageKey,
              );
              const gameName =
                capture.game?.name ?? t("captures.common.unknownGame");
              const game = capture.game
                ? {
                    id: capture.game.id,
                    name: capture.game.name,
                    coverUrl: capture.game.coverUrl,
                  }
                : undefined;
              return (
                <div
                  key={capture.id}
                  className={
                    "group bg-paper-3 border-line relative aspect-square overflow-hidden rounded-lg border"
                  }
                >
                  <button
                    type={"button"}
                    onClick={() => onOpenViewer(visible, index, galleryTitle)}
                    aria-label={t("feed.card.openCapture", {
                      current: index + 1,
                      total: visible.length,
                    })}
                    className={
                      "focus-visible:ring-focus absolute inset-0 z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset"
                    }
                  >
                    {source ? (
                      <img
                        src={source}
                        alt={capture.caption ?? gameName}
                        width={capture.width > 0 ? capture.width : undefined}
                        height={
                          capture.height > 0 ? capture.height : undefined
                        }
                        loading={"lazy"}
                        decoding={"async"}
                        className={
                          "pointer-events-none h-full w-full select-none object-cover"
                        }
                      />
                    ) : (
                      <span
                        className={
                          "text-muted grid h-full w-full place-items-center"
                        }
                      >
                        <IconPhoto size={18} stroke={1.5} aria-hidden />
                      </span>
                    )}
                  </button>
                  <div
                    className={
                      "bg-media-scrim/40 pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-end justify-center p-1 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 motion-reduce:transition-none"
                    }
                  >
                    <button
                      type={"button"}
                      onClick={() =>
                        openPost(
                          game ? { capture, game } : { capture },
                        )
                      }
                      className={
                        "bg-brand text-brand-filled-text focus-visible:ring-focus pointer-events-none min-h-7 w-full rounded-md px-2 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 group-focus-within:pointer-events-auto group-hover:pointer-events-auto"
                      }
                    >
                      {t("feed.rail.post")}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
