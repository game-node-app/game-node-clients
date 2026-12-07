import { useMemo, useState } from "react";
import {
  ActionIcon,
  Box,
  Button,
  Group,
  Slider,
  Stack,
  Text,
} from "@mantine/core";
import { useMediaQuery } from "@mantine/hooks";
import { useI18nContext, useTranslation } from "@repo/locales";
import type { CaptureCropDto } from "@repo/wrapper/server";
import {
  IconArrowLeft,
  IconCheck,
  IconCrop,
  IconInfoCircle,
  IconPhoto,
  IconRefresh,
  IconZoomIn,
} from "@tabler/icons-react";
import Cropper, { type Area } from "react-easy-crop";
import { Modal, cn } from "#@/util";
import { ThemeScope } from "#@/theme/ThemeScope";
import { CaptureContextBadge } from "../primitives";
import {
  CAPTURE_CROP_ASPECTS,
  type CaptureCropAspectValue,
} from "../util/captureConstants";

export interface CaptureCropEditorModalProps {
  opened: boolean;
  onClose: () => void;
  imageUrl: string;
  originalWidth?: number;
  originalHeight?: number;
  slotNumber?: number;
  initialCrop?: CaptureCropDto | null;
  onConfirm: (crop: CaptureCropDto) => void;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 2;
const ZOOM_STEP = 0.05;
const DEFAULT_ASPECT: CaptureCropAspectValue = "16:9";

const ASPECT_LABEL_KEYS = {
  "16:9": "captures.crop.aspect169",
  "21:9": "captures.crop.aspect219",
  original: "captures.crop.aspectOriginal",
} as const;

const ASPECT_SHORT_LABEL_KEYS = {
  "16:9": "captures.crop.aspect169Short",
  "21:9": "captures.crop.aspect219Short",
  original: "captures.crop.aspectOriginalShort",
} as const;

const ASPECT_DESCRIPTION_KEYS = {
  "16:9": "captures.crop.aspect169Desc",
  "21:9": "captures.crop.aspect219Desc",
  original: "captures.crop.aspectOriginalDesc",
} as const;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

function readInitialArea(crop?: CaptureCropDto | null): Area | undefined {
  if (
    !crop ||
    !Number.isFinite(crop.x) ||
    !Number.isFinite(crop.y) ||
    !Number.isFinite(crop.width) ||
    !Number.isFinite(crop.height) ||
    crop.width <= 0 ||
    crop.height <= 0
  ) {
    return undefined;
  }

  return {
    x: clamp(crop.x, 0, 100),
    y: clamp(crop.y, 0, 100),
    width: clamp(crop.width, 0.01, 100),
    height: clamp(crop.height, 0.01, 100),
  };
}

/**
 * Non-destructive showcase crop editor (W5b/M4b). The original file is never
 * modified: the modal only produces percentage coordinates plus the chosen
 * showcase aspect, which the API stores on the capture/showcase slot.
 */
export function CaptureCropEditorModal({
  opened,
  onClose,
  imageUrl,
  originalWidth,
  originalHeight,
  slotNumber,
  initialCrop,
  onConfirm,
}: CaptureCropEditorModalProps) {
  return (
    <Modal
      opened={opened}
      onClose={onClose}
      fullScreen
      withCloseButton={false}
      padding={0}
      radius={0}
      closeOnEscape
      styles={{
        body: { height: "100%", padding: 0 },
        content: { height: "100%" },
      }}
    >
      {opened && (
        <CaptureCropEditorContent
          key={imageUrl}
          onClose={onClose}
          imageUrl={imageUrl}
          originalWidth={originalWidth}
          originalHeight={originalHeight}
          slotNumber={slotNumber}
          initialCrop={initialCrop}
          onConfirm={onConfirm}
        />
      )}
    </Modal>
  );
}

type CaptureCropEditorContentProps = Omit<
  CaptureCropEditorModalProps,
  "opened"
>;

function CaptureCropEditorContent({
  onClose,
  imageUrl,
  originalWidth,
  originalHeight,
  slotNumber = 1,
  initialCrop,
  onConfirm,
}: CaptureCropEditorContentProps) {
  const { t } = useTranslation();
  const { language } = useI18nContext();
  const isMobile = useMediaQuery("(max-width: 61.99em)", false, {
    getInitialValueInEffect: false,
  });

  const initialArea = useMemo(
    () => readInitialArea(initialCrop),
    [initialCrop],
  );
  const initialAspect = useMemo<CaptureCropAspectValue>(() => {
    if (!initialCrop) return DEFAULT_ASPECT;

    return CAPTURE_CROP_ASPECTS.includes(
      initialCrop.aspect as CaptureCropAspectValue,
    )
      ? (initialCrop.aspect as CaptureCropAspectValue)
      : DEFAULT_ASPECT;
  }, [initialCrop]);

  const [aspect, setAspect] = useState<CaptureCropAspectValue>(initialAspect);
  const [zoom, setZoom] = useState(() =>
    clamp(initialCrop?.zoom ?? MIN_ZOOM, MIN_ZOOM, MAX_ZOOM),
  );
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [croppedArea, setCroppedArea] = useState<Area | null>(
    initialArea ?? null,
  );

  const aspectNumber = useMemo(() => {
    if (aspect === "16:9") return 16 / 9;
    if (aspect === "21:9") return 21 / 9;

    return (originalWidth || 16) / (originalHeight || 9);
  }, [aspect, originalWidth, originalHeight]);

  const formatZoom = (value: number) =>
    new Intl.NumberFormat(language, {
      minimumFractionDigits: 1,
      maximumFractionDigits: 2,
    }).format(value);

  const dimensionsLabel =
    originalWidth && originalHeight
      ? `${originalWidth} × ${originalHeight}`
      : undefined;

  const metadata = dimensionsLabel
    ? t("captures.crop.metaSummary", {
        width: originalWidth,
        height: originalHeight,
        aspect:
          aspect === "original" ? t(ASPECT_SHORT_LABEL_KEYS.original) : aspect,
        zoom: formatZoom(zoom),
      })
    : `${t(ASPECT_SHORT_LABEL_KEYS[aspect])} · ${t("captures.crop.zoomShort")} ${formatZoom(zoom)}×`;

  const selectAspect = (next: CaptureCropAspectValue) => {
    setAspect(next);
    setCrop({ x: 0, y: 0 });
  };

  const reset = () => {
    setAspect(DEFAULT_ASPECT);
    setZoom(MIN_ZOOM);
    setCrop({ x: 0, y: 0 });
    setCroppedArea(initialArea ?? null);
  };

  const confirm = () => {
    const area = croppedArea ??
      initialArea ?? {
        x: 0,
        y: 0,
        width: 100,
        height: 100,
      };
    const round = (value: number) => Math.round(value * 100) / 100;

    onConfirm({
      x: round(clamp(area.x, 0, 100)),
      y: round(clamp(area.y, 0, 100)),
      width: round(clamp(area.width, 0.01, 100)),
      height: round(clamp(area.height, 0.01, 100)),
      zoom: round(clamp(zoom, MIN_ZOOM, MAX_ZOOM)),
      aspect: aspect as CaptureCropDto.aspect,
    });
    onClose();
  };

  const cropper = (
    <Cropper
      image={imageUrl}
      crop={crop}
      zoom={zoom}
      aspect={aspectNumber}
      minZoom={MIN_ZOOM}
      maxZoom={MAX_ZOOM}
      showGrid
      restrictPosition
      initialCroppedAreaPercentages={initialArea}
      onCropChange={setCrop}
      onCropComplete={(area) => setCroppedArea(area)}
      onZoomChange={setZoom}
    />
  );

  const aspectOptions = CAPTURE_CROP_ASPECTS.map((value) => (
    <AspectOptionCard
      key={value}
      value={value}
      active={aspect === value}
      onSelect={selectAspect}
    />
  ));

  const mobileAspectOptions = CAPTURE_CROP_ASPECTS.map((value) => {
    const active = aspect === value;

    return (
      <button
        key={value}
        type={"button"}
        aria-pressed={active}
        onClick={() => selectAspect(value)}
        className={cn(
          "focus-visible:ring-focus inline-flex shrink-0 items-center gap-1 rounded-full border px-3 py-1.5 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2",
          active
            ? "border-brand bg-brand/10 text-brand-4 font-semibold"
            : "border-line bg-paper-2 text-muted",
        )}
      >
        {active && <IconCheck size={12} aria-hidden />}
        {t(ASPECT_SHORT_LABEL_KEYS[value])}
      </button>
    );
  });

  return (
    <ThemeScope
      theme={"gamenode"}
      surface
      className={"flex h-full min-h-[100dvh] w-full flex-col"}
    >
      {isMobile ? (
        <div className={"flex h-full min-h-[100dvh] flex-col"}>
          <header
            className={
              "flex shrink-0 items-center justify-between gap-2 border-b border-line bg-paper-1 px-3 py-2.5"
            }
          >
            <ActionIcon
              variant={"subtle"}
              color={"gray"}
              aria-label={t("captures.common.back")}
              onClick={onClose}
            >
              <IconArrowLeft size={18} />
            </ActionIcon>
            <Text size="sm" fw={600}>
              {t("captures.crop.titleMobile")}
            </Text>
            <Button
              variant={"subtle"}
              color={"gray"}
              size={"compact-sm"}
              onClick={reset}
            >
              {t("captures.crop.reset")}
            </Button>
          </header>

          <div className={"relative h-[380px] shrink-0 bg-media-scrim"}>
            {cropper}
            <div
              className={
                "pointer-events-none absolute inset-x-0 bottom-3 flex justify-center px-3"
              }
            >
              <CaptureContextBadge icon={<IconPhoto size={12} />}>
                {metadata}
              </CaptureContextBadge>
            </div>
          </div>

          <div
            className={
              "relative z-10 -mt-4 flex flex-1 flex-col gap-4 overflow-y-auto rounded-t-2xl border-t border-line bg-paper-1 px-4 pb-6 pt-4"
            }
          >
            <div className={"flex gap-2 overflow-x-auto pb-1"}>
              {mobileAspectOptions}
            </div>

            <div>
              <Group justify={"space-between"} mb={4}>
                <Text size="xs" fw={600} className={"text-muted"}>
                  {t("captures.crop.zoomShort")}
                </Text>
                <Text size="xs" className={"text-brand-4 tabular-nums"}>
                  {formatZoom(zoom)}×
                </Text>
              </Group>
              <Slider
                value={zoom}
                onChange={setZoom}
                min={MIN_ZOOM}
                max={MAX_ZOOM}
                step={ZOOM_STEP}
                label={formatZoom}
                aria-label={t("captures.crop.zoomLabel")}
              />
            </div>

            <p className={"m-0 text-xs leading-relaxed text-muted"}>
              {t("captures.crop.nonDestructiveShort")}
            </p>

            <Button
              color={"brand"}
              radius={"xl"}
              fullWidth
              size={"md"}
              leftSection={<IconCrop size={16} />}
              onClick={confirm}
            >
              {t("captures.crop.confirm")}
            </Button>
          </div>
        </div>
      ) : (
        <div className={"flex h-full min-h-[100dvh] flex-col"}>
          <header
            className={
              "flex shrink-0 items-start justify-between gap-4 border-b border-line bg-paper-1 px-4 py-3"
            }
          >
            <div className={"min-w-0"}>
              <Text size="md" fw={600}>
                {t("captures.crop.title")}
              </Text>
              <Text size="xs" className={"text-muted"}>
                {dimensionsLabel
                  ? t("captures.crop.subtitle", {
                      slot: slotNumber,
                      width: originalWidth,
                      height: originalHeight,
                    })
                  : undefined}
              </Text>
            </div>

            <Group gap={"xs"} wrap={"nowrap"}>
              <Button
                variant={"default"}
                size={"sm"}
                leftSection={<IconRefresh size={14} />}
                onClick={reset}
              >
                {t("captures.crop.reset")}
              </Button>
              <Button variant={"default"} size={"sm"} onClick={onClose}>
                {t("captures.common.back")}
              </Button>
              <Button
                color={"brand"}
                size={"sm"}
                leftSection={<IconCrop size={14} />}
                onClick={confirm}
              >
                {t("captures.crop.confirm")}
              </Button>
            </Group>
          </header>

          <div className={"flex min-h-0 flex-1"}>
            <div
              className={
                "relative flex min-h-0 flex-1 flex-col overflow-hidden bg-media-scrim"
              }
            >
              <div className={"relative min-h-0 flex-1"}>{cropper}</div>
              <div
                className={
                  "pointer-events-none absolute inset-x-0 bottom-3 flex justify-center px-3"
                }
              >
                <CaptureContextBadge icon={<IconPhoto size={12} />}>
                  {metadata}
                </CaptureContextBadge>
              </div>
            </div>

            <aside
              className={
                "flex w-[360px] shrink-0 flex-col gap-5 overflow-y-auto border-l border-line bg-paper-0 p-4"
              }
            >
              <div>
                <Text size="sm" fw={600} mb={"xs"}>
                  {t("captures.crop.aspectLabel")}
                </Text>
                <Stack gap={"xs"}>{aspectOptions}</Stack>
              </div>

              <div>
                <Group justify={"space-between"} mb={6}>
                  <Text size="sm" fw={600}>
                    {t("captures.crop.zoomLabel")}
                  </Text>
                  <Text size="xs" className={"text-brand-4 tabular-nums"}>
                    {formatZoom(zoom)}×
                  </Text>
                </Group>
                <Group gap={8} wrap={"nowrap"}>
                  <IconZoomIn size={15} className={"shrink-0 text-muted"} />
                  <Slider
                    className={"w-full"}
                    value={zoom}
                    onChange={setZoom}
                    min={MIN_ZOOM}
                    max={MAX_ZOOM}
                    step={ZOOM_STEP}
                    label={formatZoom}
                    aria-label={t("captures.crop.zoomLabel")}
                  />
                </Group>
              </div>

              <div>
                <Text size="sm" fw={600} mb={"xs"}>
                  {t("captures.crop.profilePreview")}
                </Text>
                <CropPreview imageUrl={imageUrl} area={croppedArea} />
              </div>

              <Box
                className={
                  "rounded-md border border-line bg-paper-2 p-3 text-muted"
                }
              >
                <div className={"flex items-center gap-1.5"}>
                  <IconInfoCircle size={14} aria-hidden />
                  <Text size="xs" fw={600} className={"text-foreground"}>
                    {t("captures.crop.nonDestructiveTitle")}
                  </Text>
                </div>
                <p className={"m-0 mt-1 text-xs leading-relaxed"}>
                  {t("captures.crop.nonDestructiveDesc")}
                </p>
              </Box>
            </aside>
          </div>
        </div>
      )}
    </ThemeScope>
  );
}

interface AspectOptionCardProps {
  value: CaptureCropAspectValue;
  active: boolean;
  onSelect: (value: CaptureCropAspectValue) => void;
}

function AspectOptionCard({ value, active, onSelect }: AspectOptionCardProps) {
  const { t } = useTranslation();

  return (
    <button
      type={"button"}
      aria-pressed={active}
      onClick={() => onSelect(value)}
      className={cn(
        "focus-visible:ring-focus rounded-md border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2",
        active
          ? "border-brand bg-brand/10"
          : "border-line bg-paper-2 hover:border-line-strong",
      )}
    >
      <div className={"flex items-center justify-between gap-2"}>
        <span
          className={cn(
            "text-sm",
            active
              ? "font-semibold text-brand-4"
              : "font-medium text-foreground",
          )}
        >
          {t(ASPECT_LABEL_KEYS[value])}
        </span>
        {active && (
          <IconCheck
            size={14}
            className={"shrink-0 text-brand-4"}
            aria-hidden
          />
        )}
      </div>
      <p className={"m-0 mt-1 text-xs leading-snug text-muted"}>
        {t(ASPECT_DESCRIPTION_KEYS[value])}
      </p>
    </button>
  );
}

interface CropPreviewProps {
  imageUrl: string;
  area: Area | null;
}

/**
 * Live 16:9 preview of the crop. The image is scaled by the inverse of the
 * percentage area so the exact captured rectangle fills the preview box.
 */
function CropPreview({ imageUrl, area }: CropPreviewProps) {
  const safeArea = area ?? { x: 0, y: 0, width: 100, height: 100 };
  const width = clamp(safeArea.width, 1, 100);
  const height = clamp(safeArea.height, 1, 100);
  const x = clamp(safeArea.x, 0, 100);
  const y = clamp(safeArea.y, 0, 100);

  return (
    <div
      className={
        "relative aspect-video w-full overflow-hidden rounded-md border border-line bg-paper-2"
      }
    >
      <img
        src={imageUrl}
        alt={""}
        className={"absolute max-w-none"}
        style={{
          width: `${10000 / width}%`,
          height: `${10000 / height}%`,
          left: `${(-x * 100) / width}%`,
          top: `${(-y * 100) / height}%`,
        }}
      />
    </div>
  );
}
