import { useGame } from "#@/components/game/hooks/useGame";
import { DEFAULT_GAME_INFO_VIEW_DTO } from "#@/components/game/info/GameInfoView";
import { GameInfoImageCarouselModal } from "#@/components/game/info/carousel/GameInfoImageCarouselModal";
import { GamePanel } from "#@/components/game/info/layout/GamePanel";
import {
  getSafeSizedImageUrl,
  ImageSize,
} from "#@/components/game/util/getSizedImageUrl";
import { cn } from "#@/util";
import { useDisclosure } from "@mantine/hooks";
import { useTranslation } from "@repo/locales";
import { useState } from "react";

export interface GameInfoOverviewScreenshotsProps {
  gameId: number;
  className?: string;
}

/** Screenshots shown in the desktop row (3 columns, as the design). */
const OVERVIEW_SCREENSHOT_COUNT = 3;

/**
 * "Capturas de tela" panel: three IGDB screenshots (a horizontal scroller with
 * the next shot peeking on mobile) and a "Ver todas" action that opens the
 * full-size carousel.
 */
export function GameInfoOverviewScreenshots({
  gameId,
  className,
}: GameInfoOverviewScreenshotsProps) {
  const { t } = useTranslation();
  const game = useGame(gameId, DEFAULT_GAME_INFO_VIEW_DTO).data;
  const [galleryOpened, galleryUtils] = useDisclosure(false);
  const [initialIndex, setInitialIndex] = useState(0);

  const screenshots = (game?.screenshots ?? [])
    .map((screenshot) => screenshot.url)
    .filter((url): url is string => !!url);
  const previews = screenshots.slice(0, OVERVIEW_SCREENSHOT_COUNT);

  if (previews.length === 0) return null;

  const openGallery = (index: number) => {
    setInitialIndex(index);
    galleryUtils.open();
  };

  return (
    <div className={className} data-slot="overview-screenshots">
      <GameInfoImageCarouselModal
        opened={galleryOpened}
        onClose={galleryUtils.close}
        images={screenshots}
        initialIndex={initialIndex}
      />
      <GamePanel
        title={t("game.page.overview.screenshots")}
        action={
          <button
            type="button"
            onClick={() => openGallery(0)}
            className="text-[13px] font-medium text-brand"
          >
            {t("game.page.panel.viewAll")}
          </button>
        }
        // The design puts this section straight on the page on mobile and
        // inside a card from `lg` up.
        className="border-transparent bg-transparent p-0 lg:border-line lg:bg-paper-0 lg:p-6"
      >
        <div
          className={cn(
            "flex gap-2 overflow-x-auto pb-1",
            "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
            "lg:grid lg:grid-cols-3 lg:gap-3 lg:overflow-visible lg:pb-0",
          )}
          data-slot="overview-screenshots-row"
        >
          {previews.map((url, index) => (
            <button
              key={`screenshot-${index}`}
              type="button"
              onClick={() => openGallery(index)}
              aria-label={t("game.page.overview.screenshotLabel", {
                index: index + 1,
              })}
              className="w-[280px] shrink-0 overflow-clip rounded-lg lg:w-full"
            >
              <img
                src={getSafeSizedImageUrl(url, ImageSize.SCREENSHOT_BIG)}
                alt=""
                className="aspect-video w-full rounded-lg object-cover"
                loading="lazy"
                decoding="async"
              />
            </button>
          ))}
        </div>
      </GamePanel>
    </div>
  );
}
