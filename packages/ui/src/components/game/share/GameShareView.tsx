import {
  GameShareAccents,
  GameShareSegmented,
  GameShareToggleChip,
} from "#@/components/game/share/GameShareControls";
import { GameShareCard } from "#@/components/game/share/GameShareCard";
import { loadGameShareFonts } from "#@/components/game/share/GameShareFonts";
import {
  DEFAULT_GAME_SHARE_BLOCKS,
  GAME_SHARE_BLOCKS,
  GAME_SHARE_STYLES,
  type GameShareBackground,
  type GameShareBlock,
  type GameShareBlocks,
  type GameShareStyle,
  getAvailableBlocks,
} from "#@/components/game/share/gameShareModel";
import { useGameShareData } from "#@/components/game/share/useGameShareData";
import { RecapCardPreview } from "#@/components/wrapped/card/RecapCardPreview";
import {
  RECAP_CARD_FORMATS,
  SHARE_CARD_FORMATS,
  type ShareCardFormat,
} from "#@/components/wrapped/card/recapCardFormats";
import {
  RecapArtFrameContext,
  type RecapArtFrame,
} from "#@/components/wrapped/card/recapArtFrame";
import { getRecapBackdropImages } from "#@/components/wrapped/card/recapBackdropImages";
import { loadRecapFonts } from "#@/components/wrapped/card/RecapCardFonts";
import { type RecapAccent } from "#@/components/wrapped/card/recapCustomization";
import { useRecapArtDrag } from "#@/components/wrapped/hooks/useRecapArtDrag";
import {
  BackdropGallery,
  FrameFields,
  ImageAdjustments,
  MediaDropzone,
  MediaRow,
} from "#@/components/wrapped/RecapBackgroundControl";
import { exportCardImage } from "#@/components/wrapped/util/exportCardImage";
import { loadRecapPhoto } from "#@/components/wrapped/util/recapPhoto";
import { useSaveFile, useShareFile, useShareText } from "#@/context";
import { cn, createErrorNotification } from "#@/util";
import {
  ActionIcon,
  Button,
  Skeleton,
  Stack,
  Text,
  Tooltip,
  UnstyledButton,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "@repo/locales";
import { IconDownload, IconLink, IconPhoto, IconX } from "@tabler/icons-react";
import { useMutation } from "@tanstack/react-query";
import { useId, useRef, useState } from "react";

export interface GameShareViewProps {
  gameId: number;
  /** Phone layout: one scrolling column and a fixed action bar. */
  compact: boolean;
  onClose: () => void;
}

/** Tallest the preview gets: it fits the desktop stage or one phone screen. */
const PREVIEW_MAX_HEIGHT = { desktop: 576, compact: 422.4 } as const;

const PHOTO_ACCEPT = "image/jpeg,image/png,image/webp";
/** Width of a style's miniature, in pixels, per format. */
const THUMB_WIDTH = { story: 76, feed: 112, post: 90 } as const;

const CHECKERBOARD =
  "repeating-conic-gradient(var(--gn-paper-1) 0% 25%, var(--gn-paper-2) 0% 50%) 0 0 / 24px 24px";

/**
 * Share screen of a game ("Compartilhar jogo", Figma node 5702:21082): the card
 * preview, what goes on it and what is behind it, and the share/download/link
 * actions. Open to everyone: it only needs the game, and every personal block
 * (rating, playtime, achievements, platforms, library status, @handle) is left
 * out when the viewer is signed out, does not own the game or never reviewed it.
 */
export function GameShareView({
  gameId,
  compact,
  onClose,
}: GameShareViewProps) {
  const { t } = useTranslation();
  const shareFile = useShareFile();
  const shareText = useShareText();
  const saveFile = useSaveFile();
  const cardRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  const { data, isLoading, isPersonalLoading } = useGameShareData(gameId);
  // Exporting before the viewer's own data arrives would silently drop blocks
  // (the rating, say) that are switched on.
  const ready = !!data.game && !isPersonalLoading;

  const [format, setFormat] = useState<ShareCardFormat>("story");
  const [background, setBackground] = useState<GameShareBackground>("art");
  const [blocks, setBlocks] = useState<GameShareBlocks>(
    DEFAULT_GAME_SHARE_BLOCKS,
  );

  const [chosenStyle, setChosenStyle] = useState<GameShareStyle | null>(null);
  const [accent, setAccent] = useState<RecapAccent>("brand");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [photoSrc, setPhotoSrc] = useState<string | null>(null);
  const [artFrame, setArtFrame] = useState<RecapArtFrame | null>(null);

  const availableBlocks = getAvailableBlocks(data);
  // The headline style needs a playtime, and leads with it once there is one.
  const styles = GAME_SHARE_STYLES.filter(
    (key) => key !== "hours" || availableBlocks.playtime,
  );
  const style: GameShareStyle =
    chosenStyle && styles.includes(chosenStyle)
      ? chosenStyle
      : availableBlocks.playtime
        ? "hours"
        : "classic";
  // The desktop always has a picture, so the flat backgrounds do not apply.
  const backgrounds: GameShareBackground[] =
    style === "desktop"
      ? ["art", "photo"]
      : ["art", "photo", "plain", "transparent"];
  const activeBackground = backgrounds.includes(background)
    ? background
    : "art";
  const switchableBlocks = GAME_SHARE_BLOCKS.filter(
    (block) =>
      availableBlocks[block] && !(style === "hours" && block === "playtime"),
  );
  // Switched-off playtime would leave the headline style without its headline.
  const cardBlocks = style === "hours" ? { ...blocks, playtime: true } : blocks;

  const images = getRecapBackdropImages(data.game);
  const activeImage = images.some((image) => image.url === imageUrl)
    ? imageUrl!
    : undefined;
  const framable =
    activeBackground === "art" || (activeBackground === "photo" && !!photoSrc);
  const drag = useRecapArtDrag(artFrame, setArtFrame);

  const photoMutation = useMutation({
    mutationFn: (file: File) => loadRecapPhoto(file),
    onSuccess: (url) => {
      setPhotoSrc(url);
      setArtFrame(null);
    },
    onError: () =>
      createErrorNotification(new Error(t("mobile.wrapped.photo.error"))),
  });

  const renderCard = (
    target: GameShareStyle,
    targetBlocks: GameShareBlocks = cardBlocks,
  ) => (
    <RecapArtFrameContext.Provider value={artFrame}>
      <GameShareCard
        data={data}
        blocks={targetBlocks}
        format={format}
        background={activeBackground}
        style={target}
        accent={accent}
        imageUrl={activeImage}
        photoSrc={photoSrc}
      />
    </RecapArtFrameContext.Provider>
  );

  const exportImage = async () => {
    const node = cardRef.current;
    if (!node) {
      throw new Error(t("game.share.messages.generateFailed"));
    }

    return exportCardImage(node, format, {
      type: "image/png",
      filenamePrefix: `gamenode-game-${gameId}`,
      loadFonts:
        style === "desktop"
          ? async () => {
              await Promise.all([loadGameShareFonts(), loadRecapFonts()]);
            }
          : loadGameShareFonts,
    });
  };

  const shareMutation = useMutation({
    mutationFn: async () => {
      const file = await exportImage();
      await shareFile({
        file,
        title: t("game.share.title"),
        text: t("game.share.seeMoreAt", { gameId }),
        url: `https://gamenode.app/game/${gameId}`,
      });
    },
    onError: createErrorNotification,
  });

  const downloadMutation = useMutation({
    mutationFn: async () => {
      const file = await exportImage();
      const savedByApp = await saveFile(file);
      if (savedByApp) {
        notifications.show({ message: t("game.share.messages.saved") });
      }
    },
    onError: createErrorNotification,
  });

  const copyLink = async () => {
    const url = `https://gamenode.app/game/${gameId}`;

    try {
      if (!navigator.clipboard) {
        throw new Error("Clipboard is not available");
      }
      await navigator.clipboard.writeText(url);
      notifications.show({ message: t("game.share.messages.linkCopied") });
      return;
    } catch {
      // Clipboard may be unavailable; fall back to sharing the text.
    }

    try {
      await shareText(url);
    } catch (error) {
      createErrorNotification(error as Error);
    }
  };

  const pending = shareMutation.isPending || downloadMutation.isPending;
  const actionsDisabled = !ready || pending;

  const blockLabels: Record<GameShareBlock, string> = {
    rating: t("game.share.options.rating"),
    playtime: t("game.share.options.playtime"),
    achievements: t("game.share.options.achievements"),
    platforms: t("game.share.options.ownedPlatforms"),
  };

  const formatSwitch = (
    <GameShareSegmented
      ariaLabel={t("game.share.sections.format")}
      value={format}
      onChange={setFormat}
      // The export reads the live card after loading fonts, so the format
      // must not change underneath it.
      disabled={pending}
      className={compact ? undefined : "bg-body"}
      options={SHARE_CARD_FORMATS.map((key) => ({
        value: key,
        label: (
          <>
            <span>{t(`game.share.formats.${key}`)}</span>
            <span className={"text-[11px] font-normal text-muted"}>
              {`${RECAP_CARD_FORMATS[key].width}×${RECAP_CARD_FORMATS[key].height}`}
            </span>
          </>
        ),
      }))}
    />
  );

  const preview = (
    <div
      role={"img"}
      aria-label={t("game.share.previewLabel", { name: data.name })}
      className={cn(
        "flex w-full justify-center",
        framable && "cursor-grab select-none active:cursor-grabbing",
        framable && !compact && "touch-none",
      )}
      // On a phone the screen scrolls under the finger: the sliders frame there.
      {...(framable && !compact && drag)}
    >
      {data.game ? (
        <RecapCardPreview
          format={format}
          cardRef={cardRef}
          maxHeight={
            compact ? PREVIEW_MAX_HEIGHT.compact : PREVIEW_MAX_HEIGHT.desktop
          }
          frameClassName={"shrink-0 overflow-hidden"}
          frameStyle={{
            borderRadius: compact ? 9 : 12,
            border: "1px solid var(--gn-line)",
            boxSizing: "content-box",
            background:
              activeBackground === "transparent" ? CHECKERBOARD : undefined,
          }}
          testId={"game-share-card"}
        >
          {renderCard(style)}
        </RecapCardPreview>
      ) : (
        <Skeleton
          visible={isLoading}
          h={compact ? PREVIEW_MAX_HEIGHT.compact : PREVIEW_MAX_HEIGHT.desktop}
          w={compact ? 237.6 : 324}
          radius={12}
        />
      )}
    </div>
  );

  const sectionTitle = (id: string, label: string) => (
    <Text
      id={`${titleId}-${id}`}
      className={"text-[13px] font-semibold text-subtle"}
    >
      {label}
    </Text>
  );

  const size = RECAP_CARD_FORMATS[format];
  const thumbScale = THUMB_WIDTH[format] / size.width;

  const styleControl = data.game && styles.length > 1 && (
    <section
      aria-labelledby={`${titleId}-style`}
      className={"flex w-full flex-col gap-2.5"}
    >
      {sectionTitle("style", t("game.share.sections.style"))}
      <div role={"radiogroup"} className={"flex gap-3 overflow-x-auto p-0.5"}>
        {styles.map((key) => (
          <UnstyledButton
            key={key}
            role={"radio"}
            aria-checked={key === style}
            aria-label={t(`game.share.styles.${key}`)}
            disabled={pending}
            onClick={() => setChosenStyle(key)}
            className={"flex shrink-0 flex-col items-center gap-1.5"}
          >
            <span
              aria-hidden
              className={cn(
                "pointer-events-none block overflow-hidden rounded-md",
                key === style ? "ring-2 ring-brand" : "ring-1 ring-line",
              )}
              style={{
                width: THUMB_WIDTH[format],
                height: size.height * thumbScale,
              }}
            >
              <span
                className={"block"}
                style={{
                  width: size.width,
                  height: size.height,
                  transform: `scale(${thumbScale})`,
                  transformOrigin: "top left",
                }}
              >
                {renderCard(
                  key,
                  key === "hours" ? { ...blocks, playtime: true } : blocks,
                )}
              </span>
            </span>
            <span
              className={cn(
                "text-xs",
                key === style ? "font-semibold text-emphasis" : "text-subtle",
              )}
            >
              {t(`game.share.styles.${key}`)}
            </span>
          </UnstyledButton>
        ))}
      </div>
    </section>
  );

  const accentControl = (
    <section
      aria-labelledby={`${titleId}-accent`}
      className={"flex w-full flex-col gap-2.5"}
    >
      {sectionTitle("accent", t("mobile.wrapped.custom.accent"))}
      <GameShareAccents
        value={accent}
        onChange={setAccent}
        label={t("mobile.wrapped.custom.accent")}
        getLabel={(key) => t(`mobile.wrapped.custom.accents.${key}`)}
      />
    </section>
  );

  const onCard = switchableBlocks.length > 0 && (
    <section
      aria-labelledby={`${titleId}-on-card`}
      className={"flex w-full flex-col gap-2.5"}
    >
      <Text
        id={`${titleId}-on-card`}
        className={"text-[13px] font-semibold text-subtle"}
      >
        {t("game.share.sections.onCard")}
      </Text>
      <div className={"flex flex-wrap gap-2"}>
        {switchableBlocks.map((block) => (
          <GameShareToggleChip
            key={block}
            checked={blocks[block]}
            onChange={(checked) =>
              setBlocks((current) => ({ ...current, [block]: checked }))
            }
          >
            {blockLabels[block]}
          </GameShareToggleChip>
        ))}
      </div>
    </section>
  );

  const frameControl = framable && (
    <ImageAdjustments>
      <FrameFields value={artFrame} onChange={setArtFrame} />
    </ImageAdjustments>
  );

  const backgroundControl = (
    <section
      aria-labelledby={`${titleId}-background`}
      className={"flex w-full flex-col gap-2.5"}
    >
      {sectionTitle("background", t("game.share.sections.background"))}
      <GameShareSegmented
        ariaLabel={t("game.share.sections.background")}
        value={activeBackground}
        onChange={(next) => {
          setBackground(next);
          setArtFrame(null);
        }}
        disabled={pending}
        options={backgrounds.map((value) => ({
          value,
          label: t(`game.share.backgrounds.${value}`),
        }))}
      />
      <Stack gap={"md"}>
        {activeBackground === "art" && images.length > 1 && (
          <BackdropGallery
            label={t("mobile.wrapped.background.images")}
            images={images}
            selected={activeImage ?? images[0]?.url}
            getImageLabel={(number) =>
              t("mobile.wrapped.background.imageOption", { number })
            }
            onSelect={(url) => {
              setImageUrl(url);
              setArtFrame(null);
            }}
          />
        )}
        {activeBackground === "photo" &&
          (photoSrc ? (
            <MediaRow
              accept={PHOTO_ACCEPT}
              preview={
                <img
                  src={photoSrc}
                  alt={""}
                  className={"h-full w-full object-cover"}
                />
              }
              replaceLabel={t("mobile.wrapped.media.replace")}
              removeLabel={t("mobile.wrapped.photo.remove")}
              loading={photoMutation.isPending}
              onPick={(file) => photoMutation.mutate(file)}
              onRemove={() => setPhotoSrc(null)}
            />
          ) : (
            <MediaDropzone
              accept={PHOTO_ACCEPT}
              icon={<IconPhoto size={24} aria-hidden />}
              title={t("mobile.wrapped.photo.pick")}
              hint={t("mobile.wrapped.photo.formats")}
              loading={photoMutation.isPending}
              onPick={(file) => photoMutation.mutate(file)}
            />
          ))}
        {frameControl}
      </Stack>
    </section>
  );

  const actions = (
    <div className={"flex w-full gap-2.5"}>
      <Button
        className={"min-w-0 flex-1"}
        h={48}
        radius={10}
        fw={600}
        fz={15}
        loading={shareMutation.isPending}
        disabled={actionsDisabled}
        onClick={() => shareMutation.mutate()}
      >
        {t("actions.share")}
      </Button>
      <Tooltip label={t("game.share.actions.downloadImage")}>
        <ActionIcon
          variant={"default"}
          size={48}
          radius={10}
          aria-label={t("game.share.actions.downloadImage")}
          loading={downloadMutation.isPending}
          disabled={actionsDisabled}
          onClick={() => downloadMutation.mutate()}
        >
          <IconDownload size={20} />
        </ActionIcon>
      </Tooltip>
      <Tooltip label={t("game.share.actions.copyLink")}>
        <ActionIcon
          variant={"default"}
          size={48}
          radius={10}
          aria-label={t("game.share.actions.copyLink")}
          onClick={() => void copyLink()}
        >
          <IconLink size={20} />
        </ActionIcon>
      </Tooltip>
    </div>
  );

  const closeButton = (
    <ActionIcon
      variant={"subtle"}
      color={"gray"}
      size={"lg"}
      aria-label={t("actions.close")}
      onClick={onClose}
    >
      <IconX size={24} />
    </ActionIcon>
  );

  if (compact) {
    return (
      <div
        data-testid={"game-share-screen"}
        className={"flex h-full min-h-0 w-full flex-col bg-body"}
      >
        <div
          className={"flex items-center justify-between px-4 pb-3"}
          style={{
            paddingTop:
              "calc(16px + var(--ion-safe-area-top, env(safe-area-inset-top, 0px)))",
          }}
        >
          <Text
            component={"h2"}
            id={titleId}
            className={"m-0 text-xl font-bold text-emphasis"}
          >
            {t("game.labels.share")}
          </Text>
          {closeButton}
        </div>
        <div
          className={
            "flex min-h-0 flex-1 flex-col items-center gap-5 overflow-y-auto px-5 pb-6 pt-1"
          }
        >
          {formatSwitch}
          {preview}
          {styleControl}
          {accentControl}
          {backgroundControl}
          {onCard}
        </div>
        <div
          className={
            "border-0 border-t border-solid border-line bg-body px-5 pt-3"
          }
          style={{
            paddingBottom:
              "calc(16px + var(--ion-safe-area-bottom, env(safe-area-inset-bottom, 0px)))",
          }}
        >
          {actions}
        </div>
      </div>
    );
  }

  return (
    <div data-testid={"game-share-screen"} className={"flex w-full bg-body"}>
      <div
        className={cn(
          // Columns shrink with the modal (816px wide at most) instead of
          // overflowing it just above the compact breakpoint.
          "flex min-w-0 shrink basis-[436px] flex-col items-center gap-5 bg-paper-0 px-10 py-10",
        )}
      >
        <div className={"w-full max-w-[300px]"}>{formatSwitch}</div>
        {preview}
      </div>
      <div className={"flex min-w-0 shrink basis-[380px] flex-col px-8 pt-8"}>
        <div className={"flex items-start justify-between pb-6"}>
          <div className={"flex min-w-0 flex-col gap-1"}>
            <Text
              component={"h2"}
              id={titleId}
              className={"m-0 text-[22px] font-bold text-emphasis"}
            >
              {t("game.labels.share")}
            </Text>
            <Text className={"truncate text-sm text-subtle"}>{data.name}</Text>
          </div>
          {closeButton}
        </div>
        <div className={"flex flex-col gap-6 pb-6"}>
          {styleControl}
          {accentControl}
          {backgroundControl}
          {onCard}
        </div>
        <div className={"min-h-0 flex-1"} />
        {/* The options scroll with the modal; the actions stay in reach. */}
        <div
          className={
            "sticky bottom-0 border-0 border-t border-solid border-line bg-body pb-8 pt-4"
          }
        >
          {actions}
        </div>
      </div>
    </div>
  );
}
