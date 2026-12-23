import {
  ActionIcon,
  Button,
  Group,
  Progress,
  Rating,
  Stack,
  Text,
  Textarea,
} from "@mantine/core";
import { useElementSize } from "@mantine/hooks";
import { useTranslation } from "@repo/locales";
import { IconX } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { CaptureGamePickerPopover } from "#@/components/captures/upload/CaptureGamePickerPopover";
import {
  getSafeSizedImageUrl,
  ImageSize,
} from "#@/components/game/util/getSizedImageUrl";
import { useGame } from "#@/components/game/hooks/useGame";
import { GameNodeStar } from "#@/components/general/GameNodeStar";
import { useUserProfile } from "#@/components/profile/hooks/useUserProfile";
import { getRecapBackdropImages } from "#@/components/wrapped/card/recapBackdropImages";
import { cn } from "#@/util";
import { getS3StoredUpload } from "#@/util/getServerStoredImages";
import { NodeDashBackgroundPicker } from "./NodeDashBackgroundPicker";
import { NodeDashCard } from "./NodeDashCard";
import {
  isNodeDashReady,
  NODE_DASH_CRITERIA,
  NODE_DASH_HEIGHT,
  NODE_DASH_MAX_TEXT,
  NODE_DASH_WIDTH,
  normalizeNodeDashText,
  type NodeDashDraft,
} from "./nodeDashModel";
import { useExportNodeDashVideo } from "./useExportNodeDashVideo";
import type { NodeDashState } from "./useNodeDashState";
import { usePublishNodeDash } from "./usePublishNodeDash";

const readAsDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () =>
      reject(new Error("Failed to read the image.", { cause: reader.error }));
    reader.readAsDataURL(blob);
  });

/** Remote images are embedded as data URLs, so the export never depends on their host. */
function useImageData(url: string | undefined) {
  return useQuery({
    queryKey: ["feed", "node-dash-image", url],
    queryFn: async () => {
      const response = await fetch(url!, { cache: "no-cache" });
      if (!response.ok) throw new Error("Image request failed.");
      return readAsDataUrl(await response.blob());
    },
    enabled: !!url,
    staleTime: Infinity,
    retry: 1,
  });
}

export interface NodeDashProps {
  state: NodeDashState;
  layout: "web" | "mobile";
  /** The game of the page the composer is on. */
  defaultGame?: NodeDashDraft["game"];
}

/** Quick review written right in the feed, over a picture or a clip. */
export function NodeDash({ state, layout, defaultGame = null }: NodeDashProps) {
  const { t } = useTranslation();
  const userId = useUserId();
  const profile = useUserProfile(userId);
  const { draft, background, patch } = state;
  const rootRef = useRef<HTMLElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const preview = useElementSize();
  const scale = preview.width / NODE_DASH_WIDTH;
  const game = draft.game ?? defaultGame;
  const text = normalizeNodeDashText(draft.text);

  // The mobile "Criar" button can open the panel while the feed is scrolled away.
  useEffect(() => {
    rootRef.current?.scrollIntoView?.({ block: "nearest" });
  }, []);

  const gameDetails = useGame(game?.id, {
    relations: { cover: true, artworks: true, screenshots: true },
  });
  const images = getRecapBackdropImages(gameDetails.data ?? undefined);
  const artUrl =
    background.kind === "art"
      ? (images.find((image) => image.url === background.url)?.url ??
        images[0]?.url)
      : undefined;
  const art = useImageData(artUrl);
  const cover = useImageData(
    getSafeSizedImageUrl(
      game?.coverUrl ?? undefined,
      ImageSize.COVER_BIG_2X,
    ),
  );
  const avatarFile = profile.data?.avatar;
  const avatar = useImageData(
    avatarFile
      ? getS3StoredUpload(`${avatarFile.filename}.${avatarFile.extension}`)
      : undefined,
  );
  const backgroundSrc =
    background.kind === "photo" ? background.src : (art.data ?? null);

  const publish = usePublishNodeDash(state.reset);
  const video = useExportNodeDashVideo();
  const busy = publish.isPending || video.isPending;

  const criteria = NODE_DASH_CRITERIA.flatMap((key) => {
    const value = draft.criteria[key];
    return value ? [{ label: t(`feed.nodeDash.criteria.${key}`), value }] : [];
  });

  const missingMedia =
    (background.kind === "photo" && !background.src) ||
    (background.kind === "video" && !background.file);
  const ready =
    isNodeDashReady({ ...draft, game }) &&
    !missingMedia &&
    !cover.isFetching &&
    !avatar.isFetching &&
    !art.isFetching;

  const submit = () => {
    const node = cardRef.current;
    if (!node || !game) return;
    if (background.kind === "video") {
      if (background.file) video.mutate({ node, file: background.file });
      return;
    }
    publish.mutate({ node, gameId: game.id, text });
  };

  return (
    <section
      ref={rootRef}
      className={"border-line bg-paper-2 w-full rounded-xl border p-3 sm:p-4"}
      data-slot={"node-dash"}
      data-layout={layout}
    >
      <Group className={"mb-3 justify-between flex-nowrap"}>
        <Text className={"text-base font-bold uppercase"}>
          {t("feed.nodeDash.title")}
        </Text>
        <ActionIcon
          variant={"subtle"}
          color={"gray"}
          aria-label={t("feed.composer.close")}
          disabled={busy}
          onClick={state.close}
        >
          <IconX size={18} aria-hidden />
        </ActionIcon>
      </Group>

      <div
        className={cn(
          "flex gap-4",
          layout === "web" ? "flex-row items-start" : "flex-col",
        )}
      >
        <div
          ref={preview.ref}
          className={cn(
            "border-line relative shrink-0 overflow-hidden rounded-lg border",
            layout === "web" ? "w-[46%]" : "mx-auto w-full max-w-80",
          )}
          style={{ height: NODE_DASH_HEIGHT * scale }}
          aria-hidden
        >
          {background.kind === "video" && background.url && (
            <video
              key={background.url}
              src={background.url}
              autoPlay
              muted
              loop
              playsInline
              className={"absolute inset-0 h-full w-full object-cover"}
            />
          )}
          <div
            style={{
              position: "relative",
              width: NODE_DASH_WIDTH,
              transform: `scale(${scale})`,
              transformOrigin: "top left",
            }}
          >
            <NodeDashCard
              ref={cardRef}
              gameName={game?.name ?? t("feed.nodeDash.noGame")}
              cover={cover.data ?? null}
              username={profile.data?.username ?? ""}
              avatar={avatar.data ?? null}
              text={text}
              textPlaceholder={t("feed.nodeDash.placeholder")}
              score={draft.score}
              criteria={criteria}
              backgroundSrc={backgroundSrc}
              video={background.kind === "video" && !!background.url}
            />
          </div>
        </div>

        <Stack className={"min-w-0 flex-1 gap-3"}>
          <CaptureGamePickerPopover
            value={game}
            onSelect={(selected) => {
              patch({ game: selected });
              if (background.kind === "art") {
                state.setBackground({ kind: "art", url: null });
              }
            }}
            fullWidth
            disabled={busy}
          />
          <NodeDashBackgroundPicker
            value={background}
            onChange={state.setBackground}
            images={images}
            disabled={busy}
          />
          <Group className={"justify-between flex-nowrap"}>
            <Text className={"text-sm font-semibold"}>
              {t("feed.nodeDash.score")}
            </Text>
            <Rating
              emptySymbol={
                <GameNodeStar fill={"empty"} size={30} className={"text-muted"} />
              }
              fullSymbol={<GameNodeStar size={30} className={"text-brand"} />}
              fractions={2}
              allowClear
              value={draft.score ?? 0}
              onChange={(score) => patch({ score })}
              aria-label={t("feed.nodeDash.score")}
            />
          </Group>
          <Stack className={"gap-1"}>
            <Textarea
              value={draft.text}
              onChange={(event) => patch({ text: event.currentTarget.value })}
              placeholder={t("feed.nodeDash.placeholder")}
              aria-label={t("feed.nodeDash.placeholder")}
              maxLength={NODE_DASH_MAX_TEXT}
              autosize
              minRows={3}
              disabled={busy}
            />
            <Text className={"text-muted text-right text-xs tabular-nums"}>
              {draft.text.length}/{NODE_DASH_MAX_TEXT}
            </Text>
          </Stack>
          {NODE_DASH_CRITERIA.map((key) => (
            <Group key={key} className={"justify-between flex-nowrap"}>
              <Text className={"text-sm"}>
                {t(`feed.nodeDash.criteria.${key}`)}
              </Text>
              <Rating
                emptySymbol={
                  <GameNodeStar fill={"empty"} size={22} className={"text-muted"} />
                }
                fullSymbol={<GameNodeStar size={22} className={"text-brand"} />}
                fractions={2}
                allowClear
                value={draft.criteria[key] ?? 0}
                onChange={(value) =>
                  patch({ criteria: { ...draft.criteria, [key]: value } })
                }
                aria-label={t(`feed.nodeDash.criteria.${key}`)}
              />
            </Group>
          ))}
          {video.isPending && (
            <Progress value={video.progress * 100} aria-hidden />
          )}
          <Button
            radius={"xl"}
            disabled={!ready}
            loading={busy}
            onClick={submit}
          >
            {background.kind === "video"
              ? t("feed.nodeDash.exportVideo")
              : t("feed.composer.publish")}
          </Button>
        </Stack>
      </div>
    </section>
  );
}
