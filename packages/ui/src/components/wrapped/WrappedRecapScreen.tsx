import { RecapArtFrameContext } from "#@/components/wrapped/card/recapArtFrame";
import { useRecapArtDrag } from "#@/components/wrapped/hooks/useRecapArtDrag";
import {
  CenteredLoading,
  TextLink,
  useGames,
  useUserId,
  useUserProfile,
} from "#@/components";
import { useViewportHeight } from "#@/components/general/hooks/useViewportHeight";
import { TitleWrappedIcon } from "#@/components/general/icons/title/TitleWrappedIcon";
import { HeadingIcon } from "#@/components/general/HeadingIcon";
import { RecapStoreSync } from "#@/components/recap/RecapStoreSync";
import { RecapCardPreview } from "#@/components/wrapped/card/RecapCardPreview";
import { RecapAuraCard } from "#@/components/wrapped/card/RecapAuraCard";
import {
  getRecapBackGameIds,
  RecapBackCard,
} from "#@/components/wrapped/card/RecapBackCard";
import { RecapBentoCard } from "#@/components/wrapped/card/RecapBentoCard";
import {
  RecapBattleBackCard,
  RecapBattleCard,
} from "#@/components/wrapped/card/RecapBattleCard";
import {
  RecapVersusBackCard,
  RecapVersusCard,
} from "#@/components/wrapped/card/RecapVersusCard";
import { RecapDashCard } from "#@/components/wrapped/card/RecapDashCard";
import { RecapPosterCard } from "#@/components/wrapped/card/RecapPosterCard";
import { RecapPostCard } from "#@/components/wrapped/card/RecapPostCard";
import {
  RecapPostHeroCard,
  RecapPostPodiumCard,
  RecapPostRankingCard,
  RecapPostStatsCard,
} from "#@/components/wrapped/card/RecapPostCards";
import {
  RecapMagazineWideCard,
  RecapMosaicWideCard,
  RecapPodiumWideCard,
  RecapTradingWideCard,
} from "#@/components/wrapped/card/RecapFeedCards";
import {
  RecapLeaderboardCard,
  RecapLeaderboardWideCard,
} from "#@/components/wrapped/card/RecapLeaderboardCard";
import { RecapMagazineCard } from "#@/components/wrapped/card/RecapMagazineCard";
import {
  RecapDesktopCard,
  RecapDesktopBackCard,
} from "#@/components/wrapped/card/RecapDesktopCard";
import { RecapTradingCard } from "#@/components/wrapped/card/RecapTradingCard";
import { RecapReceiptCard } from "#@/components/wrapped/card/RecapReceiptCard";
import { RecapMosaicCard } from "#@/components/wrapped/card/RecapMosaicCard";
import {
  loadRecapFonts,
  RecapCardFonts,
} from "#@/components/wrapped/card/RecapCardFonts";
import { RecapSummaryCard } from "#@/components/wrapped/card/RecapSummaryCard";
import {
  DEFAULT_RECAP_CUSTOMIZATION,
  RECAP_BACKDROP_BLUR,
  RECAP_BACKDROP_OPACITY,
  RECAP_OVERLAY_DEFAULT_OPACITY,
  type RecapCustomization,
} from "#@/components/wrapped/card/recapCustomization";
import {
  RecapBackgroundControl,
  type RecapBackground,
} from "#@/components/wrapped/RecapBackgroundControl";
import { RecapCustomizePanel } from "#@/components/wrapped/RecapCustomizePanel";
import {
  RecapTemplatePicker,
  type RecapTemplate,
} from "#@/components/wrapped/RecapTemplatePicker";
import {
  getRecapPreviewBox,
  getRecapPreviewMaxHeight,
  RECAP_CARD_FORMATS,
  type RecapCardFormat,
} from "#@/components/wrapped/card/recapCardFormats";
import {
  useRecapSummary,
  type RecapPeriod,
} from "#@/components/wrapped/hooks/useRecapSummary";
import { useRecapPlayedGames } from "#@/components/wrapped/hooks/useRecapPlayedGames";
import { getRecapFigures } from "#@/components/wrapped/util/recapFigures";
import {
  getRecapMediaRect,
  type RecapMediaTemplate,
} from "#@/components/wrapped/card/recapMedia";
import {
  at,
  formatPlaytime,
  RECAP_COLORS,
} from "#@/components/wrapped/card/recapCardTheme";
import { useSaveFile } from "#@/context";
import { exportCardImage } from "#@/components/wrapped/util/exportCardImage";
import {
  exportRecapVideo,
  isRecapVideoSupported,
  RECAP_VIDEO_MAX_SECONDS,
} from "#@/components/wrapped/util/exportRecapVideo";
import { loadRecapPhoto } from "#@/components/wrapped/util/recapPhoto";
import { useAppExperience } from "#@/theme/AppThemeProvider";
import { cn, createErrorNotification } from "#@/util";
import {
  ActionIcon,
  Button,
  Group,
  Loader,
  Progress,
  SegmentedControl,
  Stack,
  Text,
  Title,
  Tooltip,
  Transition,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "@repo/locales";
import { useElementSize, useMediaQuery } from "@mantine/hooks";
import {
  IconAdjustmentsHorizontal,
  IconDeviceMobile,
  IconDownload,
  IconInfoCircle,
  IconPhoto,
  IconUpload,
} from "@tabler/icons-react";
import { useMutation } from "@tanstack/react-query";
import { toPng } from "html-to-image";
import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type TouchEvent,
} from "react";

/** Portrait templates for Story and posts, landscape ones for Feed. */
const TEMPLATES_BY_FORMAT: Record<RecapCardFormat, RecapTemplate[]> = {
  story: [
    "poster",
    "dash",
    "magazine",
    "desktop",
    "battle",
    "versus",
    "trading",
    "bento",
    "aura",
    "receipt",
    "leaderboard",
    "mosaic",
  ],
  post: [
    "post",
    "postRanking",
    "postHero",
    "postPodium",
    "postStats",
    "desktop",
    "battle",
    "versus",
  ],
  feed: [
    "summary",
    "podiumWide",
    "magazineWide",
    "desktop",
    "battle",
    "versus",
    "tradingWide",
    "leaderboardWide",
    "mosaicWide",
  ],
};

interface Props {
  /**
   * The function called when the user clicks the SHARE button.
   * Should throw errors if share is not possible.
   * @param file
   * @param back The back side of the card, when the user asked for one.
   */
  onShare: (file: File, back?: File) => Promise<void>;
  /**
   * The period the screen opens on, e.g. when coming from a home screen widget that
   * summarises the year.
   * @default "week"
   */
  initialPeriod?: RecapPeriod;
  /**
   * On wide screens, fits the whole editor in the window: it takes over the
   * web shell's empty topbar, the preview shrinks to the space left and only
   * the options panel scrolls. Needs the Mantine `AppShell` around it.
   * @default false
   */
  fitViewport?: boolean;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () =>
      reject(new Error("Failed to render the video overlay."));
    image.src = src;
  });
}

const WrappedRecapScreen = ({
  onShare,
  initialPeriod = "week",
  fitViewport = false,
}: Props) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLDivElement>(null);
  const { t } = useTranslation();
  const userId = useUserId()!;
  const username = useUserProfile(userId).data?.username;

  // Phones get a one-screen layout: the card is the hero and the controls live
  // in a bottom sheet. Wide screens keep the two-column editor.
  const isWide = useMediaQuery("(min-width: 64em)", false);
  const compact = !isWide;
  const viewportHeight = useViewportHeight();
  const isExtraWide = useMediaQuery("(min-width: 80em)", false);
  const fits = fitViewport && isExtraWide;
  // Wide enough to give the template gallery a column of its own.
  const threeColumns = isExtraWide;
  const isHuge = useMediaQuery("(min-width: 100em)", false);
  // The console topbar is painted and would cover the title.
  const isConsole = useAppExperience() === "console";
  const { ref: previewAreaRef, height: previewAreaHeight } = useElementSize();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetTab, setSheetTab] = useState<"format" | "backdrop" | "style">(
    "backdrop",
  );
  const swipeStartX = useRef<number | null>(null);

  const [recapPeriod, setRecapPeriod] = useState<RecapPeriod>(initialPeriod);
  const [format, setFormat] = useState<RecapCardFormat>("story");
  const [template, setTemplate] = useState<RecapTemplate>("poster");
  const [custom, setCustom] = useState<RecapCustomization>(
    DEFAULT_RECAP_CUSTOMIZATION,
  );

  // Video hero (Poster in Story format)
  const videoSupported = isRecapVideoSupported();
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoProgress, setVideoProgress] = useState(0);

  // What fills the top of the card: the game's art, a photo or a clip. The
  // picked files are kept when the user goes back to another choice, and the
  // overlay darkens a photo or clip for contrast.
  const [background, setBackground] = useState<RecapBackground>("art");
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [overlay, setOverlay] = useState(RECAP_OVERLAY_DEFAULT_OPACITY);

  const videoUrlRef = useRef<string | null>(null);

  // The preview URL is created when a file is picked, not in an effect, so the
  // <video> source is ready on the same render as the file.
  const changeVideoFile = (file: File | null) => {
    if (videoUrlRef.current) {
      URL.revokeObjectURL(videoUrlRef.current);
    }
    videoUrlRef.current = file ? URL.createObjectURL(file) : null;
    setVideoFile(file);
    setVideoUrl(videoUrlRef.current);
  };

  // While the customize panel is open the floating tab bar slides out of the way
  // (apps style `body.gn-hide-tabbar`), freeing its space for the controls.
  useEffect(() => {
    if (!compact) return;
    document.body.classList.toggle("gn-hide-tabbar", sheetOpen);
    return () => document.body.classList.remove("gn-hide-tabbar");
  }, [compact, sheetOpen]);

  useEffect(() => {
    return () => {
      if (videoUrlRef.current) {
        URL.revokeObjectURL(videoUrlRef.current);
        videoUrlRef.current = null;
      }
    };
  }, []);

  const photoMutation = useMutation({
    mutationFn: (file: File) => loadRecapPhoto(file),
    onSuccess: (url) => setPhotoUrl(url),
    onError: () =>
      createErrorNotification(new Error(t("mobile.wrapped.photo.error"))),
  });

  const resetCustomization = () => {
    setCustom(DEFAULT_RECAP_CUSTOMIZATION);
    setBackground("art");
    setPhotoUrl(null);
    changeVideoFile(null);
    setOverlay(RECAP_OVERLAY_DEFAULT_OPACITY);
  };

  // Summary template data
  const summaryQuery = useRecapSummary(recapPeriod);
  const current = summaryQuery.data?.current;
  const summaryGamesQuery = useGames(
    {
      gameIds: summaryQuery.data?.topGames.map((top) => top.gameId) ?? [],
      relations: { cover: true, artworks: true, screenshots: true },
    },
    false,
    "off",
  );
  // Older servers only rank five games, so the back side lists its own.
  const rankedPlayed = summaryQuery.data?.playedGames;
  const playedGamesQuery = useRecapPlayedGames(
    recapPeriod,
    !!summaryQuery.data && !rankedPlayed,
  );
  const backGameIds = summaryQuery.data
    ? getRecapBackGameIds(
        rankedPlayed?.map((played) => played.gameId) ??
          playedGamesQuery.data ??
          [],
        summaryQuery.data,
        template,
        format,
      )
    : [];
  const backGamesQuery = useGames(
    { gameIds: backGameIds, relations: { cover: true } },
    false,
    "off",
  );
  const figures = summaryQuery.data
    ? getRecapFigures(summaryQuery.data)
    : undefined;

  const isLoading = summaryQuery.isLoading || summaryGamesQuery.isLoading;
  const isReady =
    summaryQuery.data != undefined && summaryGamesQuery.data != undefined;
  const hasActivity = figures?.hasActivity ?? false;
  const isEmpty = isReady && !hasActivity;

  const periodText = t(`mobile.wrapped.card.period.${recapPeriod}`);

  // Games that can provide the backdrop art, in ranking order.
  const backdropGames = (summaryQuery.data?.topGames ?? []).flatMap((top) => {
    const game = summaryGamesQuery.data?.find((item) => item.id === top.gameId);
    return game ? [game] : [];
  });

  const backAvailable = backGameIds.length > 0 && !!backGamesQuery.data;
  const showBack = custom.showBack && backAvailable;

  /** Renders the back side, when it is on. */
  const exportBack = async () => {
    if (!showBack) return undefined;
    if (!backRef.current) {
      throw new Error("Failed to generate final image.");
    }
    return exportCardImage(backRef.current, format, {
      filenamePrefix: "gamenode-recap-back",
    });
  };

  const saveFile = useSaveFile();

  const deliver = async (
    file: File,
    back: File | undefined,
    downloadOnly: boolean,
  ) => {
    if (downloadOnly) {
      // The app saves to the device (`true`); the web starts a browser download.
      const savedByApp = await saveFile(file);
      if (back) await saveFile(back);
      notifications.show({
        message: t(
          savedByApp
            ? "mobile.wrapped.messages.saved"
            : "mobile.wrapped.messages.downloadStarted",
        ),
      });
      return;
    }

    await (back ? onShare(file, back) : onShare(file));
  };

  const shareMutation = useMutation({
    mutationFn: async (downloadOnly: boolean = false) => {
      const node = cardRef.current;
      if (!node) {
        throw new Error("Failed to generate final image.");
      }
      const file = await exportCardImage(node, format);

      await deliver(file, await exportBack(), downloadOnly);
    },
    onError: createErrorNotification,
  });

  // The template the card is drawn with and the area its media fills.
  const activeTemplate: RecapMediaTemplate = template;
  const BackCard =
    template === "desktop"
      ? RecapDesktopBackCard
      : template === "battle"
        ? RecapBattleBackCard
        : template === "versus"
          ? RecapVersusBackCard
          : RecapBackCard;
  const mediaRect = getRecapMediaRect(activeTemplate, format);

  const videoMutation = useMutation({
    mutationFn: async (downloadOnly: boolean = false) => {
      const node = overlayRef.current;
      if (!node || !videoFile) {
        throw new Error("Failed to generate final video.");
      }
      setVideoProgress(0);
      const size = RECAP_CARD_FORMATS[format];
      await loadRecapFonts();
      const overlayUrl = await toPng(node, {
        width: size.width,
        height: size.height,
        pixelRatio: 1,
        fetchRequestInit: { method: "GET", cache: "no-cache" },
      });
      const file = await exportRecapVideo({
        file: videoFile,
        overlay: await loadImage(overlayUrl),
        format,
        hero: mediaRect,
        onProgress: setVideoProgress,
      });

      await deliver(file, await exportBack(), downloadOnly);
    },
    onError: createErrorNotification,
  });

  const periodOptions = [
    { label: t("explore.periods.week"), value: "week" },
    { label: t("explore.periods.month"), value: "month" },
    { label: t("explore.periods.year"), value: "year" },
  ];

  const getCardProps = (videoHero: boolean = false) => {
    if (!summaryQuery.data || !figures || !summaryGamesQuery.data) {
      return null;
    }

    return {
      media: {
        photoSrc: background === "photo" ? photoUrl : null,
        video: videoHero,
        overlayOpacity: overlay,
      },
      format,
      userId,
      username,
      period: recapPeriod,
      periodText,
      summary: summaryQuery.data,
      figures,
      games: summaryGamesQuery.data,
      custom,
    };
  };

  const drawTemplate = (target: RecapTemplate, videoHero: boolean = false) => {
    const props = getCardProps(videoHero);
    if (!props) return null;

    if (target === "post") return <RecapPostCard {...props} />;
    if (target === "postRanking") return <RecapPostRankingCard {...props} />;
    if (target === "postHero") return <RecapPostHeroCard {...props} />;
    if (target === "postPodium") return <RecapPostPodiumCard {...props} />;
    if (target === "postStats") return <RecapPostStatsCard {...props} />;
    if (target === "summary") {
      return <RecapSummaryCard {...props} />;
    }
    if (target === "dash") return <RecapDashCard {...props} />;
    if (target === "bento") return <RecapBentoCard {...props} />;
    if (target === "aura") return <RecapAuraCard {...props} />;
    if (target === "magazine") return <RecapMagazineCard {...props} />;
    if (target === "desktop") return <RecapDesktopCard {...props} />;
    if (target === "battle") return <RecapBattleCard {...props} />;
    if (target === "versus") return <RecapVersusCard {...props} />;
    if (target === "trading") return <RecapTradingCard {...props} />;
    if (target === "podiumWide") return <RecapPodiumWideCard {...props} />;
    if (target === "magazineWide") return <RecapMagazineWideCard {...props} />;
    if (target === "tradingWide") return <RecapTradingWideCard {...props} />;
    if (target === "leaderboardWide")
      return <RecapLeaderboardWideCard {...props} />;
    if (target === "mosaicWide") return <RecapMosaicWideCard {...props} />;
    if (target === "receipt") return <RecapReceiptCard {...props} />;
    if (target === "leaderboard") return <RecapLeaderboardCard {...props} />;
    if (target === "mosaic") return <RecapMosaicCard {...props} />;
    return <RecapPosterCard {...props} />;
  };

  const renderTemplate = (
    target: RecapTemplate,
    videoHero: boolean = false,
  ) => (
    <RecapArtFrameContext.Provider value={custom.artFrame}>
      {drawTemplate(target, videoHero)}
    </RecapArtFrameContext.Provider>
  );

  // A clip is not framed; a photo only once there is one.
  const framable =
    background === "art" || (background === "photo" && !!photoUrl);
  // On phones a swipe changes the template, so the drag waits for the panel.
  const draggable =
    framable && (!compact || (sheetOpen && sheetTab === "backdrop"));
  const artDrag = useRecapArtDrag(custom.artFrame, (artFrame) =>
    setCustom((current) => ({ ...current, artFrame })),
  );

  const renderCard = (videoHero: boolean = false) =>
    renderTemplate(template, videoHero);

  const onFormatChange = (next: RecapCardFormat) => {
    setFormat(next);
    // Each format has its own templates; keep the choice when it still exists.
    if (!TEMPLATES_BY_FORMAT[next].includes(template)) {
      setTemplate(TEMPLATES_BY_FORMAT[next][0]!);
    }
  };

  const disabled = !isReady || isEmpty;
  // The clip is the active output only when the whole video path is available;
  // otherwise the screen keeps exporting the image shown in the preview.
  const hasVideo =
    background === "video" && videoSupported && !!videoFile && !!videoUrl;

  // One export area for whichever output is active: the clip or the card.
  const exportPending = shareMutation.isPending || videoMutation.isPending;
  const exportDisabled = disabled || exportPending;
  const videoPercent = Math.round(videoProgress * 100);
  const shareLabel = hasVideo
    ? t("mobile.wrapped.buttons.shareVideo")
    : t("mobile.wrapped.buttons.shareImage");
  const downloadLabel = hasVideo
    ? t("mobile.wrapped.buttons.downloadVideo")
    : t("mobile.wrapped.buttons.downloadImage");
  const preparingLabel = videoMutation.isPending
    ? t("mobile.wrapped.buttons.preparingVideo", { progress: videoPercent })
    : t("mobile.wrapped.buttons.preparingImage");

  const shareActive = () => {
    if (hasVideo) {
      videoMutation.mutate(false);
      return;
    }
    shareMutation.mutate(false);
  };

  const downloadActive = () => {
    if (hasVideo) {
      videoMutation.mutate(true);
      return;
    }
    shareMutation.mutate(true);
  };

  const captionProps = {
    size: "xs",
    fw: 700,
    tt: "uppercase",
    c: "dimmed",
    lts: 1,
  } as const;

  const cardSize = RECAP_CARD_FORMATS[format];
  const templateOptions = TEMPLATES_BY_FORMAT[format];

  const openSheet = (tab: "format" | "backdrop" | "style") => {
    setSheetTab(tab);
    setSheetOpen(true);
  };

  const emptyMessage = isEmpty && (
    <Text c={"red"}>
      {t("mobile.wrapped.messages.noPlaytime")}{" "}
      <TextLink href={"/preferences/connections"}>
        {t("mobile.importer.clickHere")}
      </TextLink>{" "}
    </Text>
  );

  const previewMaxHeight = compact
    ? sheetOpen
      ? Math.max(140, viewportHeight * 0.26)
      : Math.max(240, viewportHeight - 440)
    : fits && previewAreaHeight > 0
      ? previewAreaHeight
      : getRecapPreviewMaxHeight(viewportHeight);

  // Stands in for the card with its final size, so nothing around it moves
  // when the card arrives (or when there is nothing to show on phones).
  const placeholder = isLoading ? (
    <CenteredLoading />
  ) : compact && emptyMessage ? (
    // Wider than the card box, which is too narrow for it on short phones.
    <div className={"w-[calc(100vw-2rem)] max-w-sm shrink-0"}>
      {emptyMessage}
    </div>
  ) : null;

  // With the back on, both sides show: Story cards side by side, Feed stacked.
  // X cards stack on wide screens, where the preview column has height to spare.
  const stacked =
    showBack && (format === "feed" || (format === "post" && !compact));
  const sideMaxHeight = stacked
    ? (previewMaxHeight - 12) / 2
    : previewMaxHeight;
  const backProps = showBack ? getCardProps() : null;

  const previewContent: ReactNode = (
    <>
      {placeholder && (
        <div
          data-slot={"recap-preview-placeholder"}
          className={"mx-auto flex items-center justify-center text-center"}
          style={getRecapPreviewBox(format, previewMaxHeight)}
        >
          {placeholder}
        </div>
      )}
      {isReady && !isEmpty && (
        // The card is rasterized as-is, so its subtree keeps the dark theme
        // variables the exported artwork is designed against.
        <div
          data-gn-scope={"dark"}
          className={cn("flex w-full gap-3", stacked && "flex-col")}
        >
          <div
            data-slot={"recap-preview-card"}
            className={cn(
              "min-w-0 flex-1",
              draggable &&
                "cursor-grab touch-none select-none active:cursor-grabbing",
            )}
            {...(draggable && {
              ...artDrag,
              onTouchStart: (event: TouchEvent) => event.stopPropagation(),
            })}
          >
            <RecapCardPreview
              format={format}
              cardRef={cardRef}
              maxHeight={sideMaxHeight}
            >
              {hasVideo ? (
                <div
                  className={"relative w-full h-full"}
                  style={{ background: RECAP_COLORS.ground }}
                >
                  <video
                    src={videoUrl!}
                    autoPlay
                    loop
                    muted
                    playsInline
                    className={"object-cover"}
                    style={{
                      ...at(
                        mediaRect.x,
                        mediaRect.y,
                        mediaRect.width,
                        mediaRect.height,
                      ),
                      borderRadius: mediaRect.radius,
                    }}
                  />
                  <div className={"absolute inset-0"}>{renderCard(true)}</div>
                </div>
              ) : (
                renderCard()
              )}
            </RecapCardPreview>
          </div>
          {backProps && (
            <div className={"min-w-0 flex-1"}>
              <RecapCardPreview
                format={format}
                cardRef={backRef}
                maxHeight={sideMaxHeight}
                testId={"recap-card-back"}
              >
                <RecapArtFrameContext.Provider value={custom.artFrame}>
                  <BackCard
                    {...backProps}
                    games={[...backProps.games, ...(backGamesQuery.data ?? [])]}
                    gameIds={backGameIds}
                    template={activeTemplate}
                  />
                </RecapArtFrameContext.Provider>
              </RecapCardPreview>
            </div>
          )}
        </div>
      )}
      {hasVideo && isReady && (
        // Off-screen copy with a transparent hero: the encoder draws the
        // background and the clip underneath this image.
        <div
          aria-hidden
          data-gn-scope={"dark"}
          style={{
            position: "fixed",
            left: -99999,
            top: 0,
            pointerEvents: "none",
          }}
        >
          <div
            ref={overlayRef}
            style={{ width: cardSize.width, height: cardSize.height }}
          >
            {renderCard(true)}
          </div>
        </div>
      )}
    </>
  );

  const templateGallery = (columns: number) => (
    <Stack gap={12}>
      <Text {...captionProps}>{t("mobile.wrapped.labels.template")}</Text>
      <RecapTemplatePicker
        value={template}
        options={templateOptions}
        format={format}
        columns={columns}
        getLabel={(value) => t(`mobile.wrapped.templates.${value}`)}
        onChange={setTemplate}
        renderPreview={(option) => renderTemplate(option)}
      />
    </Stack>
  );

  // The gallery inside the options column or sheet. Feed thumbnails are wide.
  const templatePicker = (
    <>
      {templateGallery(format === "feed" ? 2 : 3)}
      <div className={"h-px bg-line/40"} />
    </>
  );

  const backgroundControl = (
    <RecapBackgroundControl
      value={background}
      onChange={setBackground}
      onReset={resetCustomization}
      games={backdropGames}
      custom={custom}
      onCustomChange={setCustom}
      defaultOpacity={RECAP_BACKDROP_OPACITY[activeTemplate]}
      defaultBlur={RECAP_BACKDROP_BLUR[activeTemplate]}
      photoUrl={photoUrl}
      photoLoading={photoMutation.isPending}
      onPickPhoto={(file) => {
        setCustom((current) => ({ ...current, artFrame: null }));
        photoMutation.mutate(file);
      }}
      onRemovePhoto={() => setPhotoUrl(null)}
      videoSupported={videoSupported}
      videoFile={videoFile}
      videoUrl={videoUrl}
      videoMaxSeconds={RECAP_VIDEO_MAX_SECONDS}
      onPickVideo={changeVideoFile}
      overlay={overlay}
      onOverlayChange={setOverlay}
    />
  );

  const formatControl = (
    <SegmentedControl
      aria-label={t("mobile.wrapped.labels.format")}
      fullWidth
      data={[
        { label: t("mobile.wrapped.formats.story"), value: "story" },
        { label: t("mobile.wrapped.formats.feed"), value: "feed" },
        { label: t("mobile.wrapped.formats.post"), value: "post" },
      ]}
      value={format}
      disabled={exportPending}
      onChange={(value) => onFormatChange(value as RecapCardFormat)}
    />
  );

  const exportProgress = videoMutation.isPending && (
    <Progress value={videoPercent} animated aria-label={preparingLabel} />
  );

  const exportStatus = exportPending && (
    <Text size={"xs"} c={"dimmed"} role={"status"} aria-live={"polite"}>
      {preparingLabel}
    </Text>
  );

  const hasEstimate = current != null && current.estimatedPlaytimeSeconds > 0;

  const periodControl = (className: string) => (
    <div className={cn("flex flex-col gap-1", className)}>
      <SegmentedControl
        aria-label={t("mobile.wrapped.labels.period")}
        data={periodOptions}
        value={recapPeriod}
        disabled={exportPending}
        onChange={(value) => setRecapPeriod(value as RecapPeriod)}
      />
      {hasEstimate ? (
        <Group gap={"xs"}>
          <Text size={"sm"} c={"dimmed"}>
            {t("mobile.wrapped.card.hoursPlayed")}{" "}
            <strong>~{formatPlaytime(current.totalPlaytimeSeconds)}</strong>
          </Text>
          <Tooltip
            label={t("recap.playtime.estimateExplanation")}
            events={{ hover: true, focus: true, touch: true }}
            multiline
            w={280}
            withArrow
          >
            <ActionIcon
              aria-label={t("recap.playtime.estimateDetails")}
              size={"sm"}
              variant={"subtle"}
              color={"gray"}
            >
              <IconInfoCircle size={16} aria-hidden />
            </ActionIcon>
          </Tooltip>
        </Group>
      ) : (
        // On phones the line sits above the card: it always keeps its place,
        // so the card does not move whether or not there is an estimate.
        compact && <div aria-hidden className={"h-[22px]"} />
      )}
    </div>
  );

  if (compact) {
    const templateIndex = Math.max(templateOptions.indexOf(template), 0);
    const goToTemplate = (next: number) => {
      const target = templateOptions[next];
      if (target) setTemplate(target);
    };
    const chips = [
      {
        tab: "format" as const,
        label: t(`mobile.wrapped.formats.${format}`),
        Icon: IconDeviceMobile,
      },
      {
        tab: "backdrop" as const,
        label: t("mobile.wrapped.labels.backdrop"),
        Icon: IconPhoto,
      },
      {
        tab: "style" as const,
        label: t("mobile.wrapped.labels.style"),
        Icon: IconAdjustmentsHorizontal,
      },
    ];

    return (
      <div className={"flex flex-col w-full gap-3"}>
        <RecapCardFonts />
        {!sheetOpen && (
          <Group gap={10} wrap={"nowrap"} align={"center"}>
            <HeadingIcon icon={TitleWrappedIcon} size={28} />
            <Title order={2}>{t("mobile.wrapped.title")}</Title>
          </Group>
        )}
        {periodControl("w-full")}

        <div
          className={"flex flex-1 flex-col justify-center touch-pan-y min-h-40"}
          onTouchStart={(event) => {
            swipeStartX.current = event.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(event) => {
            const start = swipeStartX.current;
            swipeStartX.current = null;
            const end = event.changedTouches[0]?.clientX;
            if (start == null || end == null || exportPending) return;
            const delta = end - start;
            if (Math.abs(delta) < 40) return;
            goToTemplate(templateIndex + (delta < 0 ? 1 : -1));
          }}
        >
          {previewContent}
        </div>

        {!sheetOpen && (
          <Group justify={"center"} gap={"xs"}>
            <Text size={"xs"} fw={500} c={"dimmed"}>
              {t(`mobile.wrapped.templates.${template}`)}
            </Text>
            {templateOptions.map((option, index) => (
              <button
                key={option}
                type={"button"}
                aria-label={t(`mobile.wrapped.templates.${option}`)}
                aria-current={index === templateIndex}
                disabled={exportPending}
                onClick={() => goToTemplate(index)}
                className={cn(
                  "h-1.5 rounded-full border-0 p-0 transition-all",
                  index === templateIndex
                    ? "w-4 bg-brand"
                    : "w-1.5 bg-line-strong/50",
                )}
              />
            ))}
          </Group>
        )}

        {!sheetOpen && (
          <>
            <div className={"grid grid-cols-3 gap-2"}>
              {chips.map(({ tab, label, Icon }) => (
                <Button
                  key={tab}
                  variant={"default"}
                  size={"sm"}
                  px={"xs"}
                  disabled={disabled || exportPending}
                  leftSection={<Icon size={16} />}
                  onClick={() => openSheet(tab)}
                  classNames={{ inner: "justify-center" }}
                >
                  {label}
                </Button>
              ))}
            </div>

            <Stack gap={"xs"}>
              {exportProgress}
              <Group className="w-full gap-xs" wrap={"nowrap"}>
                <Button
                  size={"lg"}
                  type={"button"}
                  onClick={shareActive}
                  disabled={exportDisabled}
                  aria-busy={exportPending || undefined}
                  leftSection={
                    exportPending ? (
                      <Loader size={16} />
                    ) : (
                      <IconUpload size={20} />
                    )
                  }
                  className={"flex-grow"}
                >
                  {shareLabel}
                </Button>
                <ActionIcon
                  size={"input-lg"}
                  variant={"default"}
                  disabled={exportDisabled}
                  onClick={downloadActive}
                  aria-label={downloadLabel}
                >
                  <IconDownload />
                </ActionIcon>
              </Group>
              {exportStatus}
            </Stack>
            {userId && <RecapStoreSync />}
          </>
        )}

        <Transition
          mounted={sheetOpen}
          transition={"slide-up"}
          duration={280}
          timingFunction={"cubic-bezier(0.22, 1, 0.36, 1)"}
        >
          {(transitionStyles) => (
            <div
              style={transitionStyles}
              className={
                "flex flex-col gap-3 rounded-t-2xl border border-b-0 border-line bg-paper-0 p-3"
              }
            >
              <Group justify={"space-between"}>
                <Text fw={700}>{t("mobile.wrapped.labels.customize")}</Text>
                <Button size={"compact-sm"} onClick={() => setSheetOpen(false)}>
                  {t("mobile.wrapped.labels.done")}
                </Button>
              </Group>
              <SegmentedControl
                fullWidth
                value={sheetTab}
                onChange={(value) => setSheetTab(value as typeof sheetTab)}
                data={[
                  { label: t("mobile.wrapped.labels.format"), value: "format" },
                  {
                    label: t("mobile.wrapped.labels.backdrop"),
                    value: "backdrop",
                  },
                  { label: t("mobile.wrapped.labels.style"), value: "style" },
                ]}
              />
              <div
                className={
                  "-mx-2 overflow-y-auto overscroll-contain px-2 py-1 pb-2"
                }
                // Everything above (header, period, card, panel title and tabs) plus the floating tab bar
                // must stay on screen, so the controls scroll inside what is left.
                style={{
                  height: Math.max(140, viewportHeight * 0.74 - 252),
                }}
              >
                {sheetTab === "format" && (
                  <Stack gap={"lg"}>
                    {formatControl}
                    {templatePicker}
                  </Stack>
                )}
                {sheetTab === "backdrop" && backgroundControl}
                {sheetTab === "style" && (
                  <RecapCustomizePanel
                    value={custom}
                    onChange={setCustom}
                    backAvailable={backAvailable}
                  />
                )}
              </div>
            </div>
          )}
        </Transition>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex flex-col w-full max-w-[120rem] mx-auto p-4 gap-6",
        !fits && "mb-20",
        // The heights cancel the shell's main paddings, so the page is exactly
        // one window tall.
        fits &&
          (isConsole
            ? "h-[calc(100dvh-var(--app-shell-header-offset,0px)-2*var(--app-shell-padding,0px))] min-h-[600px]"
            : "h-[calc(100dvh-var(--app-shell-padding,0px))] min-h-[600px] mt-[calc(-1*(var(--app-shell-header-offset,0px)+var(--app-shell-padding,0px)))]"),
      )}
    >
      <RecapCardFonts />
      <div
        className={cn(
          "flex flex-wrap items-center justify-between gap-4",
          // Clears the topbar's search and notification buttons.
          fits && !isConsole && "[@media(max-width:1599px)]:pr-28",
        )}
      >
        <Group gap={10} wrap={"nowrap"} align={"center"}>
          <HeadingIcon icon={TitleWrappedIcon} size={32} />
          <Title order={2}>{t("mobile.wrapped.title")}</Title>
        </Group>
        {periodControl("w-full sm:w-72")}
      </div>

      {emptyMessage}
      {userId && <RecapStoreSync />}

      <div
        className={cn(
          "grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_384px]",
          // Media queries in JS: the breakpoints here are not Tailwind's.
          threeColumns &&
            (isHuge
              ? "lg:grid-cols-[400px_minmax(0,1fr)_384px]"
              : "lg:grid-cols-[264px_minmax(0,1fr)_340px]"),
          fits
            ? "min-h-0 flex-1 grid-rows-[minmax(0,1fr)] items-stretch"
            : "items-start",
        )}
      >
        {threeColumns && (
          <fieldset
            disabled={exportPending}
            inert={exportPending || undefined}
            className={cn(
              "m-0 min-w-0 rounded-2xl border border-line bg-paper-0 p-4 transition-opacity",
              fits && "min-h-0 overflow-y-auto overscroll-contain",
              exportPending && "opacity-50",
            )}
          >
            {templateGallery((isHuge ? 3 : 2) - (format === "feed" ? 1 : 0))}
          </fieldset>
        )}

        <div
          className={cn(
            "rounded-2xl p-6 min-h-48 flex flex-col gap-4 border border-line",
            fits ? "min-h-0" : "lg:sticky lg:top-sticky-safe",
          )}
          style={{
            background:
              "radial-gradient(700px 500px at 50% 0%, color-mix(in srgb, var(--gn-brand) 15%, transparent), transparent), var(--gn-paper-0)",
          }}
        >
          <div className={"flex items-center justify-between gap-4"}>
            <Text {...captionProps}>{t("mobile.wrapped.labels.preview")}</Text>
            <Text {...captionProps}>
              {cardSize.width} × {cardSize.height} · {hasVideo ? "MP4" : "JPG"}
            </Text>
          </div>

          <div
            ref={previewAreaRef}
            className={cn("flex-1", fits && "relative min-h-0 overflow-hidden")}
          >
            <div
              className={cn(
                "flex h-full flex-col justify-center",
                // Out of flow, so the card never stretches the measured area.
                fits && "absolute inset-0",
              )}
            >
              {previewContent}
            </div>
          </div>

          <div className={"flex justify-center"}>
            <fieldset
              disabled={exportPending}
              className={cn(
                "border-0 p-0 m-0 min-w-0 transition-opacity",
                exportPending && "opacity-50",
              )}
            >
              <SegmentedControl
                aria-label={t("mobile.wrapped.labels.format")}
                className={"w-56"}
                data={[
                  { label: t("mobile.wrapped.formats.story"), value: "story" },
                  { label: t("mobile.wrapped.formats.feed"), value: "feed" },
                  { label: t("mobile.wrapped.formats.post"), value: "post" },
                ]}
                value={format}
                disabled={exportPending}
                onChange={(value) => onFormatChange(value as RecapCardFormat)}
              />
            </fieldset>
          </div>
        </div>

        <div
          className={cn(
            "flex min-w-0 flex-col gap-6 rounded-2xl border border-line bg-paper-0 p-6",
            fits && "min-h-0 overflow-y-auto overscroll-contain",
          )}
        >
          {/* An export reads the preview as it is now, so every control that
              changes the preview or the output is locked while it runs. */}
          <fieldset
            disabled={exportPending}
            inert={exportPending || undefined}
            className={cn(
              "border-0 p-0 m-0 min-w-0 shrink-0 transition-opacity",
              exportPending && "opacity-50",
            )}
          >
            <Stack gap={"xl"}>
              {!threeColumns && templatePicker}
              {backgroundControl}

              <div className={"h-px bg-line/40"} />

              <RecapCustomizePanel
                value={custom}
                onChange={setCustom}
                backAvailable={backAvailable}
              />
            </Stack>
          </fieldset>

          <Stack
            gap={"xs"}
            className={cn(
              "z-10 -mx-6 -mb-6 mt-auto shrink-0 rounded-b-2xl border-t border-line bg-paper-0 px-6 pb-6 pt-5 lg:sticky",
              // A sticky offset starts inside the scroller's padding.
              fits ? "-bottom-6" : "lg:bottom-0",
            )}
          >
            {exportProgress}
            <Group className="w-full gap-xs" wrap={"nowrap"}>
              <Button
                size={"md"}
                type={"button"}
                onClick={shareActive}
                disabled={exportDisabled}
                aria-busy={exportPending || undefined}
                leftSection={exportPending ? <Loader size={16} /> : undefined}
                className={"flex-grow"}
              >
                {shareLabel}
              </Button>
              <Tooltip label={downloadLabel}>
                <ActionIcon
                  size={"input-md"}
                  variant={"default"}
                  disabled={exportDisabled}
                  onClick={downloadActive}
                  aria-label={downloadLabel}
                >
                  <IconDownload />
                </ActionIcon>
              </Tooltip>
            </Group>
            {exportStatus}
          </Stack>
        </div>
      </div>
    </div>
  );
};

export { WrappedRecapScreen };
