import { useUserId } from "#@/components/auth/hooks/useUserId";
import { CenteredErrorMessage } from "#@/components/general/CenteredErrorMessage";
import { CenteredLoading } from "#@/components/general/CenteredLoading";
import { useSettingsModalState } from "#@/components/settings/hooks/useSettingsModalState";
import { CaptureCropEditorModal } from "#@/components/captures/crop/CaptureCropEditorModal";
import { CaptureShowcaseEditorModal } from "#@/components/captures/showcase/CaptureShowcaseEditorModal";
import { getCaptureImageUrl } from "#@/components/captures/util/captureConstants";
import { cn } from "#@/util";
import { ProfileBanner } from "#@/components/profile/view/ProfileBanner";
import { ProfileUserInfo } from "#@/components/profile/view/ProfileUserInfo";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { SupporterBadge } from "#@/components/supporter/perks/SupporterBadge";
import { useUserProfile } from "#@/components/profile/hooks/useUserProfile";
import { getActiveSupporterPerks } from "#@/components/supporter/perks/supporterPerks";
import { Button, Group, Paper, Stack, Title } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import type { CaptureCropDto, CaptureResponseDto } from "@repo/wrapper/server";
import { IconCrown, IconPhoto } from "@tabler/icons-react";
import {
  useState,
  type CSSProperties,
  type PropsWithChildren,
  type ReactNode,
} from "react";

export interface ProfileUserInfoWithBannerProps extends PropsWithChildren {
  userId: string;
  navigation?: ReactNode;
  /** Inside a profile tab: a slim header, so the panel starts on screen. */
  compact?: boolean;
}

interface CoverCropRequest {
  imageUrl: string;
  originalWidth?: number;
  originalHeight?: number;
  slotNumber?: number;
  initialCrop: CaptureCropDto | null;
  onConfirm: (crop: CaptureCropDto) => void;
}

const ProfileUserInfoWithBanner = ({
  userId,
  navigation,
  compact = false,
  children,
}: ProfileUserInfoWithBannerProps) => {
  const { t } = useTranslation();
  const settings = useSettingsModalState();
  const isOwner = useUserId() === userId;
  const profileQuery = useUserProfile(userId);
  const profile = profileQuery.data;
  const perks = getActiveSupporterPerks(profile);

  const [showcaseEditorOpened, setShowcaseEditorOpened] = useState(false);
  const [cropRequest, setCropRequest] = useState<CoverCropRequest | null>(null);

  if (profileQuery.isLoading) return <CenteredLoading />;
  if (!profile) {
    return <CenteredErrorMessage message={t("profile.messages.fetchFailed")} />;
  }

  const accentVars: CSSProperties | undefined = perks?.theme
    ? ({
        "--profile-accent": perks.accent,
        "--profile-accent-text": perks.accentInk,
        "--profile-accent-soft": perks.accentSoft,
      } as CSSProperties)
    : undefined;

  const openShowcaseCrop = (
    capture: CaptureResponseDto,
    slotIndex: number,
    currentCrop: CaptureCropDto | null,
    onConfirm: (crop: CaptureCropDto) => void,
  ) => {
    const imageUrl = getCaptureImageUrl(capture.imageUrl);
    if (!imageUrl) return;

    setCropRequest({
      imageUrl,
      originalWidth: capture.width,
      originalHeight: capture.height,
      slotNumber: slotIndex + 1,
      initialCrop: currentCrop,
      onConfirm: (crop) => {
        onConfirm(crop);
        setCropRequest(null);
      },
    });
  };

  const coverCapture = profile.coverCapture ?? null;

  /*
   * One owner control on the banner. A capture cover is edited where it lives,
   * in the showcase editor (its "Profile cover" block). Otherwise the banner
   * editor opens, which takes an upload or one of the owner's captures. A
   * banner video wins over both, so its owner manages it from Settings.
   */
  const bannerControl =
    isOwner && !profile.bannerVideo
      ? coverCapture
        ? {
            label: t("captures.cover.changeCover"),
            onClick: () => setShowcaseEditorOpened(true),
          }
        : {
            label: profile.banner
              ? t("settings.profile.images.changeBanner")
              : t("profile.overview.addBanner"),
            onClick: () => settings.open("profile", "images"),
          }
      : null;
  const hasBannerImage = !!coverCapture || !!profile.banner;

  return (
    <Stack
      id="profile-user-info-banner"
      className="w-full min-w-0 gap-6"
      style={accentVars}
    >
      {compact && (
        <Paper component="header" radius="lg" withBorder className="bg-body">
          <Stack className="px-4 py-4 sm:px-8" gap="sm">
            <Group gap="sm" wrap="nowrap" className="min-w-0">
              <UserAvatar
                userId={userId}
                profile={profile}
                alt={profile.username}
                size={48}
              />
              <Title order={1} size="h3" className="min-w-0 truncate">
                {profile.username}
              </Title>
              {perks?.badge && <SupporterBadge variant="full" perks={perks} />}
            </Group>
            {navigation}
          </Stack>
        </Paper>
      )}
      {!compact && (
        <Paper component="header" radius="lg" withBorder className="bg-body">
          <ProfileBanner userId={userId} layout="cover">
            {bannerControl && (
              <Button
                // Over imagery it needs the media pair; an empty banner is a
                // theme surface, so it takes the theme's own button.
                variant={hasBannerImage ? "unstyled" : "default"}
                radius="md"
                size="compact-sm"
                className={cn(
                  "absolute end-4 top-4",
                  hasBannerImage &&
                    "border-media/20 bg-media-scrim/80 text-media hover:bg-media-scrim inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium backdrop-blur-sm",
                )}
                leftSection={<IconPhoto size={14} aria-hidden />}
                onClick={bannerControl.onClick}
              >
                {bannerControl.label}
              </Button>
            )}
            {perks?.theme && (
              <Group
                data-testid="supporter-theme-strip"
                gap={6}
                justify="flex-end"
                className="absolute inset-x-0 bottom-0 h-6 px-4 text-sm font-semibold sm:h-7"
                style={{ backgroundColor: perks.accent, color: perks.onAccent }}
              >
                <IconCrown size={16} aria-hidden />
                {t("supporter.badge.label")}
              </Group>
            )}
          </ProfileBanner>
          <Stack className="px-4 pb-4 sm:px-8" gap="md">
            <ProfileUserInfo profile={profile} perks={perks} />
            {navigation}
          </Stack>
        </Paper>
      )}
      {children}
      <CaptureShowcaseEditorModal
        opened={showcaseEditorOpened}
        onClose={() => setShowcaseEditorOpened(false)}
        userId={userId}
        onRequestCrop={openShowcaseCrop}
      />
      {cropRequest && (
        <CaptureCropEditorModal
          opened
          onClose={() => setCropRequest(null)}
          imageUrl={cropRequest.imageUrl}
          originalWidth={cropRequest.originalWidth}
          originalHeight={cropRequest.originalHeight}
          slotNumber={cropRequest.slotNumber}
          initialCrop={cropRequest.initialCrop}
          onConfirm={cropRequest.onConfirm}
        />
      )}
    </Stack>
  );
};

export { ProfileUserInfoWithBanner };
