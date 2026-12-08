import { Button, Switch } from "@mantine/core";
import { useI18nContext, useTranslation } from "@repo/locales";
import type { CapturesMomentCountDto } from "@repo/wrapper/server";
import { IconEyeOff } from "@tabler/icons-react";
import { getCaptureMomentLabelKey } from "#@/components/captures/primitives/CaptureMomentChip";
import {
  CAPTURE_MAX_FILE_SIZE_BYTES,
  formatCaptureBytes,
  formatCapturePlaytimeHours,
} from "#@/components/captures/util/captureConstants";
import { GamePanel } from "../layout/GamePanel";

export interface GameCapturesSidebarProps {
  gameName?: string | null;
  viewerPlaytimeMinutes?: number | null;
  noSpoilers: boolean;
  onNoSpoilersChange: (value: boolean) => void;
  topMoments?: CapturesMomentCountDto[];
  onUpload: () => void;
}

/** 36x20 switch track of the design, shared by the side panel and mobile card. */
export const CAPTURE_SPOILER_SWITCH_STYLES = {
  root: { width: 36, flexShrink: 0 },
  track: { width: 36, minWidth: 36, height: 20 },
  thumb: { width: 16, height: 16 },
} as const;

/**
 * Desktop right column of the captures tab: the upload invitation, the
 * "No spoilers" switch with the viewer's playtime and the moment breakdown of
 * the game.
 */
export function GameCapturesSidebar({
  gameName,
  viewerPlaytimeMinutes,
  noSpoilers,
  onNoSpoilersChange,
  topMoments = [],
  onUpload,
}: GameCapturesSidebarProps) {
  const { t } = useTranslation();
  const { language } = useI18nContext();
  const viewerHours = formatCapturePlaytimeHours(viewerPlaytimeMinutes);
  const maxMomentCount = topMoments.reduce(
    (max, entry) => Math.max(max, entry.count),
    0,
  );

  return (
    <div className="flex w-full flex-col gap-3">
      <GamePanel className="lg:p-5" contentClassName="gap-4">
        <div className="flex flex-col gap-1.5">
          <p className="text-foreground m-0 text-[16px] font-semibold">
            {t("game.page.captures.shareMomentTitle")}
          </p>
          <p className="text-dimmed-2 m-0 text-[13px] leading-4">
            {t("game.page.captures.shareMomentDescription", {
              game: gameName ?? "",
            })}
          </p>
        </div>
        <Button
          color="brand"
          fullWidth
          onClick={onUpload}
          className="h-11 rounded-lg text-[14px] font-semibold"
        >
          {t("captures.common.upload")}
        </Button>
        <p className="text-dimmed-1 m-0 text-[12px]">
          {t("game.page.captures.uploadFormats", {
            size: formatCaptureBytes(CAPTURE_MAX_FILE_SIZE_BYTES, language),
          })}
        </p>
      </GamePanel>

      <GamePanel className="lg:p-5" contentClassName="gap-4">
        <div className="flex items-center gap-3">
          <IconEyeOff
            size={20}
            className="text-dimmed-2 shrink-0"
            aria-hidden
          />
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <p className="text-foreground m-0 text-[14px] font-semibold">
              {t("game.page.captures.noSpoilersTitle")}
            </p>
            {viewerHours != null && (
              <p className="text-dimmed-2 m-0 text-[12px] leading-4">
                {t("game.page.captures.noSpoilersReached", {
                  hours: viewerHours,
                })}
              </p>
            )}
          </div>
          <Switch
            color="brand"
            checked={noSpoilers}
            onChange={(event) =>
              onNoSpoilersChange(event.currentTarget.checked)
            }
            aria-label={t("game.page.captures.noSpoilersTitle")}
            styles={CAPTURE_SPOILER_SWITCH_STYLES}
          />
        </div>
        <p className="text-dimmed-2 m-0 text-[13px] leading-4">
          {t("game.page.captures.noSpoilersDescription")}
        </p>
      </GamePanel>

      {topMoments.length > 0 && (
        <GamePanel
          className="lg:p-5"
          contentClassName="gap-3"
          title={t("game.page.captures.topMomentsTitle")}
        >
          {topMoments.slice(0, 5).map((entry) => (
            <div
              key={entry.moment}
              className="flex flex-col gap-2"
              data-slot="game-captures-top-moment"
            >
              <div className="text-foreground flex items-center justify-between gap-3 text-[14px]">
                <span className="font-medium">
                  {t(getCaptureMomentLabelKey(entry.moment))}
                </span>
                <span className="font-semibold tabular-nums">
                  {entry.count}
                </span>
              </div>
              <div className="bg-nav-raised h-1.5 overflow-hidden rounded-[3px]">
                <div
                  className="bg-brand h-full rounded-[3px]"
                  style={{
                    width: `${
                      maxMomentCount > 0
                        ? Math.round((entry.count / maxMomentCount) * 100)
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          ))}
        </GamePanel>
      )}
    </div>
  );
}
