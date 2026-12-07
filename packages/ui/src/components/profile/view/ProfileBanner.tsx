import {
  PROFILE_BANNER_DESKTOP_ASPECT,
  PROFILE_BANNER_DESKTOP_SIZE,
  PROFILE_BANNER_IMAGE_STYLE,
  PROFILE_BANNER_MOBILE_SIZE,
} from "#@/components/profile/util/profileBannerLayout";
import { ProfileEditBannerUploader } from "#@/components/profile/edit/ProfileEditBannerUploader";
import { useUserProfile } from "#@/components/profile/hooks/useUserProfile";
import { ProfileVideo } from "#@/components/profile/view/ProfileVideo";
import { useCaptureShowcase } from "#@/components/captures/hooks/useCaptureShowcase";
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
import { QueryClientContext } from "@tanstack/react-query";
import { useI18nContext, useTranslation } from "@repo/locales";
import { IconCameraPlus, IconPhoto } from "@tabler/icons-react";
import { useContext, type CSSProperties, type PropsWithChildren } from "react";

interface ProfileBannerProps extends PropsWithChildren {
  userId: string;
  showEditButton?: boolean;
  customSource?: string;
  layout?: "cover" | "compact";
}

/**
 * Capture used as the profile cover (W1/M1). Reads the showcase once the
 * profile confirms there is no local preview or banner video taking over.
 *
 * Kept as its own component so `ProfileBanner` can render in embedders that do
 * not mount a query client (standalone previews/tests) without throwing on the
 * showcase hook.
 */
function ProfileShowcaseCoverLayer({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const { language } = useI18nContext();
  const showcase = useCaptureShowcase(userId);
  const cover = showcase.data?.coverCapture;
  const imageUrl = getCaptureImageUrl(cover?.imageUrl);

  if (!cover || !imageUrl) return null;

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
  // QueryClientContext returns undefined outside a provider, which lets the
  // banner keep working on standalone previews (edit form, tests).
  const queryClient = useContext(QueryClientContext);

  const banner = profile.data?.banner;
  const bannerVideo = profile.data?.bannerVideo;
  const bannerSrc = banner
    ? getS3StoredUpload(`${banner.filename}.${banner.extension}`)
    : undefined;
  const image = customSource ?? bannerSrc;
  const showShowcaseCover = !!queryClient && !customSource && !bannerVideo;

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
          backgroundImage: image ? `url(${image})` : undefined,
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
        {showShowcaseCover && <ProfileShowcaseCoverLayer userId={userId} />}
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
