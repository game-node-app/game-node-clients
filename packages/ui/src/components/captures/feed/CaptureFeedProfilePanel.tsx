import { Button, Skeleton } from "@mantine/core";
import { IconCloudUpload } from "@tabler/icons-react";
import { useI18nContext, useTranslation } from "@repo/locales";
import type { CaptureResponseDto } from "@repo/wrapper/server";
import { authClient } from "#@/components/auth/authClient";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { useUserProfile } from "#@/components/profile/hooks/useUserProfile";
import { Link } from "#@/util";
import { useCaptureQuota } from "../hooks/useCaptureQuota";
import { useUserCaptures } from "../hooks/useUserCaptures";
import { CaptureTile } from "../primitives/CaptureTile";
import { formatCaptureBytes } from "../util/captureConstants";

const LATEST_COUNT = 6;

export interface CaptureFeedProfilePanelProps {
  onOpenViewer: (
    captures: CaptureResponseDto[],
    initialIndex: number,
    contextTitle?: string,
  ) => void;
  onOpenUpload?: () => void;
}

/**
 * Left rail of the web feed: the signed-in viewer's mini profile (avatar,
 * username, capture count and storage meter) and a grid with their latest
 * captures. Renders nothing for signed-out viewers.
 */
export function CaptureFeedProfilePanel({
  onOpenViewer,
  onOpenUpload,
}: CaptureFeedProfilePanelProps) {
  const { t } = useTranslation();
  const { language } = useI18nContext();
  const viewerId = useUserId();
  const session = authClient.useSession();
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
  const username = profile.data?.username ?? session.data?.user.name;
  const profileHref = `/profile/${viewerId}`;
  const capturesHref = `/profile/${viewerId}/captures`;

  return (
    <div className={"flex flex-col gap-6"} data-slot="capture-feed-profile">
      <div className={"flex flex-col gap-4"}>
        <Link href={profileHref} className={"flex items-center gap-3"}>
          <span className={"border-brand shrink-0 rounded-full border-2 p-0.5"}>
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
              <span className={"text-muted block text-xs"}>
                <span className={"text-foreground font-semibold tabular-nums"}>
                  {quota.data.totalCaptures}
                </span>{" "}
                {t("captures.feed.panelCaptures")}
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

        {onOpenUpload && (
          <Button
            color={"brand"}
            size={"sm"}
            radius={"xl"}
            leftSection={<IconCloudUpload size={16} aria-hidden />}
            onClick={onOpenUpload}
          >
            {t("captures.common.upload")}
          </Button>
        )}
      </div>

      <section>
        <div className={"mb-3 flex items-center justify-between gap-2"}>
          <h2 className={"text-muted m-0 text-sm font-semibold"}>
            {t("captures.feed.panelLatest")}
          </h2>
          {visible.length > 0 && (
            <Link
              href={capturesHref}
              className={"text-muted hover:text-foreground text-xs font-medium"}
            >
              {t("captures.feed.panelViewAll")}
            </Link>
          )}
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
            {visible.map((capture, index) => (
              <CaptureTile
                key={capture.id}
                capture={capture}
                aspectRatio={1}
                isOwner
                showMeta={false}
                className={"rounded-md"}
                onClick={() =>
                  onOpenViewer(
                    visible,
                    index,
                    t("captures.viewer.galleryOf", {
                      username: username ?? "",
                    }),
                  )
                }
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
