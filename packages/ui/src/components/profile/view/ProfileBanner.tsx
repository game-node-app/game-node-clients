import {
  PROFILE_BANNER_DESKTOP_ASPECT,
  PROFILE_BANNER_DESKTOP_SIZE,
  PROFILE_BANNER_IMAGE_STYLE,
  PROFILE_BANNER_MOBILE_SIZE,
} from "#@/components/profile/util/profileBannerLayout";
import { ProfileEditBannerUploader } from "#@/components/profile/edit/ProfileEditBannerUploader";
import { useUserProfile } from "#@/components/profile/hooks/useUserProfile";
import { ProfileVideo } from "#@/components/profile/view/ProfileVideo";
import { CaptureContextBadge } from "#@/components/captures/primitives/CaptureContextBadge";
import {
  formatCapturePlaytimeHours,
  getCaptureCropStyle,
  getCaptureImageUrl,
} from "#@/components/captures/util/captureConstants";
import { Modal, cn } from "#@/util";
import { getS3StoredUpload } from "#@/util/getServerStoredImages";
import { ActionIcon, Box, Center, Paper } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { useI18nContext, useTranslation } from "@repo/locales";
import type { ProfileCoverCaptureResponseDto } from "@repo/wrapper/server";
import { IconCameraPlus, IconPhoto } from "@tabler/icons-react";
import { type CSSProperties, type PropsWithChildren } from "react";

interface ProfileBannerProps extends PropsWithChildren {
  userId: string;
  showEditButton?: boolean;
  customSource?: string;
  layout?: "cover" | "compact";
}

/**
 * Capture chosen as the profile cover. It arrives with the profile itself, so
 * the banner never needs a second request (which used to paint the old banner
 * first and then swap it out).
 */
function ProfileCoverCaptureLayer({
  cover,
  imageUrl,
}: {
  cover: ProfileCoverCaptureResponseDto;
  imageUrl: string;
}) {
  const { t } = useTranslation();
  const { language } = useI18nContext();

  const gameName = cover.game?.name ?? t("captures.common.unknownGame");
  const hours = formatCapturePlaytimeHours(cover.playtimeMinutesAtCapture);
  const formattedHours = hours?.toLocaleString(language);
  const compactLabel =
    formattedHours != null
      ? t("captures.cover.badgeShort", {
          game: gameName,
          hours: formattedHours,
        })
      : t("captures.cover.badgeNoHours", { game: gameName });

  return (
    <>
      <img
        data-testid={"profile-cover-capture"}
        src={imageUrl}
        alt={""}
        style={getCaptureCropStyle(cover.crop)}
        className={"absolute inset-0 h-full w-full"}
      />
      {/* Sits above the supporter strip (h-6/h-7 at the bottom edge). */}
      <div
        className={
          "pointer-events-none absolute end-3 bottom-8 z-10 flex max-w-[calc(100%-1.5rem)] justify-end sm:end-4 sm:bottom-9"
        }
      >
        <CaptureContextBadge
          className={"hidden sm:inline-flex"}
          icon={<IconPhoto size={12} aria-hidden />}
        >
          {formattedHours != null
            ? t("captures.cover.badge", {
                game: gameName,
                hours: formattedHours,
              })
            : t("captures.cover.badgeNoHours", { game: gameName })}
        </CaptureContextBadge>
        <CaptureContextBadge
          className={"sm:hidden"}
          icon={<IconPhoto size={12} aria-hidden />}
        >
          {compactLabel}
        </CaptureContextBadge>
      </div>
    </>
  );
}

const ProfileBanner = ({
  userId,
  showEditButton = false,
  customSource,
  layout = "compact",
  children,
}: ProfileBannerProps) => {
  const profile = useUserProfile(userId);

  const banner = profile.data?.banner;
  const bannerVideo = profile.data?.bannerVideo;
  const bannerSrc = banner
    ? getS3StoredUpload(`${banner.filename}.${banner.extension}`)
    : undefined;
  const coverCapture = profile.data?.coverCapture ?? null;
  // A local preview or a published video takes over, so the cover capture (and
  // the banner underneath it) must not paint.
  const coverImageUrl =
    !customSource && !bannerVideo
      ? getCaptureImageUrl(coverCapture?.imageUrl)
      : undefined;
  const image = customSource ?? bannerSrc;

  const coverSizes = {
    "--profile-banner-mobile-height": `${PROFILE_BANNER_MOBILE_SIZE.height}px`,
    "--profile-banner-desktop-height": `${PROFILE_BANNER_DESKTOP_SIZE.height}px`,
    "--profile-banner-desktop-aspect": PROFILE_BANNER_DESKTOP_ASPECT,
  } as CSSProperties;

  const [editBannerModalOpen, editBannerModalUtils] = useDisclosure();

  return (
    <Box
      data-testid={"profile-banner"}
      className="relative w-full overflow-hidden rounded-t-lg"
    >
      <Paper
        radius={0}
        style={{
          ...PROFILE_BANNER_IMAGE_STYLE,
          ...(layout === "cover" && coverSizes),
          backgroundImage:
            !coverImageUrl && image ? `url(${image})` : undefined,
        }}
        className={cn(
          "relative w-full",
          layout === "cover"
            ? "h-[var(--profile-banner-mobile-height)] sm:h-auto sm:max-h-[var(--profile-banner-desktop-height)] sm:aspect-[var(--profile-banner-desktop-aspect)]"
            : "min-h-48",
        )}
      >
        {/* A locally selected image replaces the banner, so the published
            video must not play over the preview. */}
        {!customSource && bannerVideo && (
          <ProfileVideo
            video={bannerVideo}
            poster={bannerSrc}
            className={"absolute inset-0"}
          />
        )}
        {coverCapture && coverImageUrl && (
          <ProfileCoverCaptureLayer
            cover={coverCapture}
            imageUrl={coverImageUrl}
          />
        )}
        {layout === "cover" && (
          <Box
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-media-scrim/60 to-transparent via-transparent"
          />
        )}
        {editBannerModalOpen && (
          <Modal
            opened={editBannerModalOpen}
            onClose={editBannerModalUtils.close}
            fullScreen
          >
            <ProfileEditBannerUploader onClose={editBannerModalUtils.close} />
          </Modal>
        )}
        {showEditButton && (
          <Center
            className={
              "absolute left-1/2 right-1/2 -translate-x-1/2 -translate-y-1/2 top-1/2 bottom-1/2"
            }
          >
            <ActionIcon
              size={"xl"}
              radius={"xl"}
              variant={"default"}
              onClick={editBannerModalUtils.open}
              className={""}
            >
              <IconCameraPlus />
            </ActionIcon>
          </Center>
        )}
      </Paper>
      {children}
    </Box>
  );
};

export { ProfileBanner };
