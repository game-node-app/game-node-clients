import {
  DEFAULT_RECAP_ART_FRAME,
  RECAP_ART_ZOOM_MAX,
  type RecapArtFrame,
} from "#@/components/wrapped/card/recapArtFrame";
import { getRecapBackdropImages } from "#@/components/wrapped/card/recapBackdropImages";
import type { RecapCustomization } from "#@/components/wrapped/card/recapCustomization";
import { RecapGameSelect } from "#@/components/wrapped/RecapGameSelect";
import { cn } from "#@/util";
import {
  Accordion,
  Button,
  FileButton,
  Group,
  Loader,
  NumberInput,
  Slider,
  Stack,
  Text,
  UnstyledButton,
} from "@mantine/core";
import { useTranslation } from "@repo/locales";
import type { Game } from "@repo/wrapper/server";
import {
  IconDeviceGamepad2,
  IconPhoto,
  IconVideo,
  IconX,
} from "@tabler/icons-react";
import { useState, type ReactNode } from "react";

/** What fills the top of the card: the game's art, a photo or a clip. */
export type RecapBackground = "art" | "photo" | "video";

const BACKGROUNDS: RecapBackground[] = ["art", "photo", "video"];
const BACKGROUND_ICONS: Record<RecapBackground, ReactNode> = {
  art: <IconDeviceGamepad2 size={16} aria-hidden />,
  photo: <IconPhoto size={16} aria-hidden />,
  video: <IconVideo size={16} aria-hidden />,
};
/** Images shown before the list is expanded. */
const GALLERY_PREVIEW = 6;
const PHOTO_ACCEPT = "image/jpeg,image/png,image/webp";
const VIDEO_ACCEPT = "video/mp4,video/quicktime,video/webm";

interface PercentFieldProps {
  label: string;
  /** From 0 to 1. */
  value: number;
  onChange: (next: number) => void;
  hint?: string;
  /** Range in percent. */
  min?: number;
  max?: number;
}

/** Name and typeable value on top, the slider across the whole width below. */
export function PercentField({
  label,
  value,
  onChange,
  hint,
  min = 0,
  max = 100,
}: PercentFieldProps) {
  const percent = Math.round(value * 100);

  return (
    <Stack gap={8}>
      <Group justify={"space-between"} wrap={"nowrap"}>
        <Text size={"sm"} fw={500}>
          {label}
        </Text>
        <NumberInput
          aria-label={`${label} (%)`}
          variant={"filled"}
          size={"xs"}
          w={60}
          min={min}
          max={max}
          step={5}
          suffix={"%"}
          allowDecimal={false}
          hideControls
          clampBehavior={"strict"}
          classNames={{ input: "text-center tabular-nums" }}
          value={percent}
          onChange={(next) => {
            if (typeof next === "number") onChange(next / 100);
          }}
        />
      </Group>
      <Slider
        min={min}
        max={max}
        step={1}
        size={"sm"}
        thumbSize={16}
        label={null}
        aria-label={label}
        value={percent}
        onChange={(next) => onChange(next / 100)}
      />
      {hint && (
        <Text size={"xs"} c={"dimmed"}>
          {hint}
        </Text>
      )}
    </Stack>
  );
}

interface DropzoneProps {
  accept: string;
  title: string;
  hint: string;
  icon: ReactNode;
  loading?: boolean;
  onPick: (file: File) => void;
}

/** Empty state of a media control: one big target that opens the picker. */
export function MediaDropzone({
  accept,
  title,
  hint,
  icon,
  loading,
  onPick,
}: DropzoneProps) {
  return (
    <FileButton
      accept={accept}
      onChange={(file) => file && onPick(file)}
      disabled={loading}
    >
      {(props) => (
        <UnstyledButton
          {...props}
          className={
            "flex min-h-24 w-full flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-line-strong bg-panel-inset px-4 py-3 text-center transition-colors hover:border-brand hover:bg-panel-raised"
          }
        >
          {loading ? <Loader size={20} /> : icon}
          <Text size={"sm"} fw={600}>
            {title}
          </Text>
          <Text size={"xs"} c={"dimmed"}>
            {hint}
          </Text>
        </UnstyledButton>
      )}
    </FileButton>
  );
}

interface MediaRowProps {
  accept: string;
  preview: ReactNode;
  name?: string;
  replaceLabel: string;
  removeLabel: string;
  loading?: boolean;
  onPick: (file: File) => void;
  onRemove: () => void;
}

/** Filled state of a media control: a thumbnail with replace and remove. */
export function MediaRow({
  accept,
  preview,
  name,
  replaceLabel,
  removeLabel,
  loading,
  onPick,
  onRemove,
}: MediaRowProps) {
  return (
    <Group wrap={"nowrap"} gap={"sm"} align={"center"}>
      <div
        className={
          "h-14 w-24 shrink-0 overflow-hidden rounded-md border border-line bg-panel-inset"
        }
      >
        {preview}
      </div>
      <Stack gap={6} className={"min-w-0 flex-1"}>
        {name && (
          <Text size={"sm"} fw={500} truncate>
            {name}
          </Text>
        )}
        <Group gap={"xs"} wrap={"nowrap"}>
          <FileButton
            accept={accept}
            onChange={(file) => file && onPick(file)}
            disabled={loading}
          >
            {(props) => (
              <Button
                {...props}
                variant={"default"}
                size={"compact-sm"}
                loading={loading}
              >
                {replaceLabel}
              </Button>
            )}
          </FileButton>
          <Button
            variant={"subtle"}
            color={"red"}
            size={"compact-sm"}
            leftSection={<IconX size={14} aria-hidden />}
            onClick={onRemove}
          >
            {removeLabel}
          </Button>
        </Group>
      </Stack>
    </Group>
  );
}

interface GalleryProps {
  label: string;
  images: { url: string; thumb: string }[];
  selected: string | undefined;
  getImageLabel: (number: number) => string;
  onSelect: (url: string) => void;
}

/** The official images of the game, to pick the one behind the card. */
export function BackdropGallery({
  label,
  images,
  selected,
  getImageLabel,
  onSelect,
}: GalleryProps) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  // A list taller than the preview grows with the panel, without a scroll of
  // its own. It stays open while the picked image is one of the hidden ones.
  const hiddenSelected =
    images.findIndex((image) => image.url === selected) >= GALLERY_PREVIEW;
  const showAll = expanded || hiddenSelected;
  const visible = showAll ? images : images.slice(0, GALLERY_PREVIEW);

  return (
    <Stack gap={8}>
      <Group justify={"space-between"} wrap={"nowrap"}>
        <Text size={"sm"} fw={500}>
          {label}
        </Text>
        {images.length > GALLERY_PREVIEW && !hiddenSelected && (
          <Button
            variant={"subtle"}
            size={"compact-xs"}
            aria-expanded={showAll}
            onClick={() => setExpanded(!expanded)}
          >
            {showAll
              ? t("mobile.wrapped.background.showLess")
              : t("mobile.wrapped.background.showAll", {
                  total: images.length,
                })}
          </Button>
        )}
      </Group>
      <div
        role={"radiogroup"}
        aria-label={label}
        className={"grid grid-cols-3 gap-2 p-0.5"}
      >
        {visible.map((image, index) => {
          const active = image.url === selected;
          return (
            <UnstyledButton
              key={image.url}
              role={"radio"}
              aria-checked={active}
              aria-label={getImageLabel(index + 1)}
              onClick={() => onSelect(image.url)}
              className={cn(
                "aspect-video overflow-hidden rounded-md bg-panel-inset transition-shadow",
                active
                  ? "ring-2 ring-brand"
                  : "ring-1 ring-line hover:ring-line-strong",
              )}
            >
              <img
                src={image.thumb}
                alt={""}
                loading={"lazy"}
                className={"h-full w-full object-cover"}
              />
            </UnstyledButton>
          );
        })}
      </div>
    </Stack>
  );
}

interface FrameFieldsProps {
  value: RecapArtFrame | null;
  onChange: (next: RecapArtFrame | null) => void;
}

/** Zoom and position of the picture; it can also be dragged on the preview. */
export function FrameFields({ value, onChange }: FrameFieldsProps) {
  const { t } = useTranslation();
  const frame = value ?? DEFAULT_RECAP_ART_FRAME;

  return (
    <Stack gap={"md"}>
      <Group justify={"space-between"} wrap={"nowrap"}>
        <Text size={"sm"} fw={600}>
          {t("mobile.wrapped.frame.title")}
        </Text>
        {value && (
          <Button
            variant={"subtle"}
            size={"compact-xs"}
            onClick={() => onChange(null)}
          >
            {t("mobile.wrapped.frame.center")}
          </Button>
        )}
      </Group>
      <Text size={"xs"} c={"dimmed"} mt={-8}>
        {t("mobile.wrapped.frame.dragHint")}
      </Text>
      <PercentField
        label={t("mobile.wrapped.frame.zoom")}
        min={100}
        max={RECAP_ART_ZOOM_MAX * 100}
        value={frame.zoom}
        onChange={(zoom) => onChange({ ...frame, zoom })}
      />
      <PercentField
        label={t("mobile.wrapped.frame.horizontal")}
        value={frame.x}
        onChange={(x) => onChange({ ...frame, x })}
      />
      <PercentField
        label={t("mobile.wrapped.frame.vertical")}
        value={frame.y}
        onChange={(y) => onChange({ ...frame, y })}
      />
    </Stack>
  );
}

/** The sliders that fine-tune the picture, closed until asked for. */
export function ImageAdjustments({ children }: { children: ReactNode }) {
  const { t } = useTranslation();

  return (
    <Accordion
      variant={"filled"}
      radius={"md"}
      chevronPosition={"right"}
      classNames={{
        item: "bg-panel-inset",
        control: "px-3",
        label: "py-3 text-sm font-semibold",
        content: "px-3 pb-3 pt-1",
      }}
    >
      <Accordion.Item value={"adjustments"}>
        <Accordion.Control>
          {t("mobile.wrapped.frame.adjustments")}
        </Accordion.Control>
        <Accordion.Panel>
          <Stack gap={"md"}>{children}</Stack>
        </Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  );
}

interface Props {
  value: RecapBackground;
  onChange: (next: RecapBackground) => void;
  /** Restores the customization and drops the media. */
  onReset: () => void;

  /** Games that can provide the art, in ranking order. */
  games: Game[];
  custom: RecapCustomization;
  onCustomChange: (next: RecapCustomization) => void;
  /** Art opacity the template uses until the user moves the slider. */
  defaultOpacity: number;
  /** Blur the template uses until the user moves the slider, in pixels. */
  defaultBlur: number;

  photoUrl: string | null;
  photoLoading: boolean;
  onPickPhoto: (file: File) => void;
  onRemovePhoto: () => void;

  videoSupported: boolean;
  videoFile: File | null;
  videoUrl: string | null;
  videoMaxSeconds: number;
  onPickVideo: (file: File | null) => void;

  /** Darkness of the overlay over a photo or clip, from 0 to 1. */
  overlay: number;
  onOverlayChange: (next: number) => void;
}

/**
 * Background of the card in one place: a choice between the game's art, a
 * photo and a clip, and only the controls that apply to the choice. Picked
 * files are kept when the user switches back and forth.
 */
export function RecapBackgroundControl({
  value,
  onChange,
  onReset,
  games,
  custom,
  onCustomChange,
  defaultOpacity,
  defaultBlur,
  photoUrl,
  photoLoading,
  onPickPhoto,
  onRemovePhoto,
  videoSupported,
  videoFile,
  videoUrl,
  videoMaxSeconds,
  onPickVideo,
  overlay,
  onOverlayChange,
}: Props) {
  const { t } = useTranslation();
  const artOpacity = custom.backdropOpacity ?? defaultOpacity;
  const artBlur = custom.backdropBlur ?? defaultBlur;
  // The art comes from the game picked, or from the most played one.
  const artGame =
    games.find((game) => game.id === custom.backdropGameId) ?? games[0];
  const artImages = getRecapBackdropImages(artGame);
  const artImage = artImages.some(
    (image) => image.url === custom.backdropImageUrl,
  )
    ? custom.backdropImageUrl!
    : artImages[0]?.url;
  const hasMedia =
    (value === "photo" && !!photoUrl) || (value === "video" && !!videoFile);

  const overlayField = (
    <PercentField
      label={t("mobile.wrapped.custom.overlay")}
      value={overlay}
      onChange={onOverlayChange}
      hint={t("mobile.wrapped.custom.overlayHint")}
    />
  );

  return (
    <Stack gap={"md"} data-testid={"recap-background"}>
      <Group justify={"space-between"} wrap={"nowrap"}>
        <Text fw={600}>{t("mobile.wrapped.background.title")}</Text>
        <Button variant={"subtle"} size={"compact-xs"} onClick={onReset}>
          {t("mobile.wrapped.custom.reset")}
        </Button>
      </Group>

      <div
        role={"radiogroup"}
        className={"grid grid-cols-3 gap-1 rounded-lg bg-panel-inset p-1"}
      >
        {BACKGROUNDS.map((option) => {
          const active = option === value;
          const label = t(`mobile.wrapped.background.${option}`);
          return (
            <UnstyledButton
              key={option}
              role={"radio"}
              aria-checked={active}
              aria-label={label}
              onClick={() => onChange(option)}
              className={cn(
                "flex min-h-9 items-center justify-center gap-1.5 rounded-md px-1 text-xs transition-colors",
                active
                  ? "bg-panel-raised font-semibold text-foreground shadow-sm"
                  : "text-muted hover:text-foreground",
              )}
            >
              {BACKGROUND_ICONS[option]}
              {label}
            </UnstyledButton>
          );
        })}
      </div>

      {value === "art" && (
        <Stack gap={"md"}>
          <RecapGameSelect
            label={t("mobile.wrapped.custom.backdropGame")}
            autoLabel={t("mobile.wrapped.custom.backdropAuto")}
            games={games}
            value={custom.backdropGameId ?? null}
            onChange={(backdropGameId) =>
              onCustomChange({
                ...custom,
                backdropGameId,
                // The images belong to a game: start over with its own.
                backdropImageUrl: null,
                artFrame: null,
              })
            }
          />
          {artImages.length > 1 && (
            <BackdropGallery
              label={t("mobile.wrapped.background.images")}
              images={artImages}
              selected={artImage}
              getImageLabel={(number) =>
                t("mobile.wrapped.background.imageOption", { number })
              }
              onSelect={(url) =>
                onCustomChange({
                  ...custom,
                  backdropImageUrl: url,
                  artFrame: null,
                })
              }
            />
          )}
          <ImageAdjustments>
            <FrameFields
              value={custom.artFrame}
              onChange={(artFrame) => onCustomChange({ ...custom, artFrame })}
            />
            <PercentField
              label={t("mobile.wrapped.custom.blur")}
              value={artBlur / 100}
              onChange={(next) =>
                onCustomChange({
                  ...custom,
                  backdropBlur: Math.round(next * 100),
                })
              }
            />
            <PercentField
              label={t("mobile.wrapped.custom.opacity")}
              value={artOpacity}
              onChange={(next) =>
                onCustomChange({ ...custom, backdropOpacity: next })
              }
            />
            {custom.backdropOpacity != null && (
              <Button
                variant={"subtle"}
                size={"compact-xs"}
                className={"self-start"}
                onClick={() =>
                  onCustomChange({ ...custom, backdropOpacity: null })
                }
              >
                {t("mobile.wrapped.custom.resetOpacity")}
              </Button>
            )}
          </ImageAdjustments>
        </Stack>
      )}

      {value === "photo" && (
        <Stack gap={"md"}>
          {photoUrl ? (
            <MediaRow
              accept={PHOTO_ACCEPT}
              preview={
                <img
                  src={photoUrl}
                  alt={""}
                  className={"h-full w-full object-cover"}
                />
              }
              replaceLabel={t("mobile.wrapped.media.replace")}
              removeLabel={t("mobile.wrapped.photo.remove")}
              loading={photoLoading}
              onPick={onPickPhoto}
              onRemove={onRemovePhoto}
            />
          ) : (
            <MediaDropzone
              accept={PHOTO_ACCEPT}
              icon={<IconPhoto size={24} aria-hidden />}
              title={t("mobile.wrapped.photo.pick")}
              hint={t("mobile.wrapped.photo.formats")}
              loading={photoLoading}
              onPick={onPickPhoto}
            />
          )}
          {hasMedia && (
            <ImageAdjustments>
              <FrameFields
                value={custom.artFrame}
                onChange={(artFrame) => onCustomChange({ ...custom, artFrame })}
              />
              {overlayField}
            </ImageAdjustments>
          )}
        </Stack>
      )}

      {value === "video" && (
        <Stack gap={"md"}>
          {!videoSupported ? (
            <Text size={"sm"} c={"dimmed"}>
              {t("mobile.wrapped.video.unsupported")}
            </Text>
          ) : videoFile ? (
            <MediaRow
              accept={VIDEO_ACCEPT}
              preview={
                videoUrl ? (
                  <video
                    src={videoUrl}
                    muted
                    playsInline
                    preload={"metadata"}
                    className={"h-full w-full object-cover"}
                  />
                ) : null
              }
              name={videoFile.name}
              replaceLabel={t("mobile.wrapped.media.replace")}
              removeLabel={t("mobile.wrapped.video.remove")}
              onPick={onPickVideo}
              onRemove={() => onPickVideo(null)}
            />
          ) : (
            <MediaDropzone
              accept={VIDEO_ACCEPT}
              icon={<IconVideo size={24} aria-hidden />}
              title={t("mobile.wrapped.video.pick")}
              hint={t("mobile.wrapped.video.formats", {
                seconds: videoMaxSeconds,
              })}
              onPick={onPickVideo}
            />
          )}
          {hasMedia && overlayField}
        </Stack>
      )}
    </Stack>
  );
}
