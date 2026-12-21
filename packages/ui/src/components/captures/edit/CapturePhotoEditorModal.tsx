import { useCallback, useEffect, useRef, useState } from "react";
import { ActionIcon, Badge, Button, Loader, Slider, Text } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import {
  IconArrowBackUp,
  IconArrowForwardUp,
  IconEye,
  IconPalette,
  IconRotate,
  IconSparkles,
  IconSun,
  IconX,
  type Icon,
} from "@tabler/icons-react";
import { Modal, cn } from "#@/util";
import {
  areCaptureEditsEqual,
  CAPTURE_EDIT_GROUPS,
  CAPTURE_EDIT_PRESETS,
  DEFAULT_CAPTURE_EDIT,
  getCaptureEditRange,
  isCaptureEditIdentity,
  normalizeCaptureEdit,
  withCapturePreset,
  type CaptureEditKey,
  type CaptureEditParams,
} from "../util/captureEdit";
import {
  CAPTURE_EDIT_PREVIEW_MAX,
  CaptureEditRenderer,
  exportCaptureEdit,
} from "../util/captureEditRenderer";
import { loadCaptureImage } from "../util/captureClientOptimize";

export interface CapturePhotoEditResult {
  /** Edited file, or the untouched source when every adjustment is zero. */
  file: File;
  params: CaptureEditParams;
  /** `true` when nothing is adjusted: the caller should restore the original. */
  isIdentity: boolean;
}

export interface CapturePhotoEditorModalProps {
  opened: boolean;
  onClose: () => void;
  /** The original photo; edits always start from it, never from a prior edit. */
  file: File;
  initialParams?: CaptureEditParams | null;
  onApply: (result: CapturePhotoEditResult) => void;
}

/**
 * Lightroom-style photo editor for captures: light, color and detail sliders
 * with presets, undo/redo and a hold-to-compare view. Adjustments render on the
 * GPU so sliders stay live; the full-size export only runs on "Apply".
 */
export function CapturePhotoEditorModal({
  opened,
  onClose,
  file,
  initialParams,
  onApply,
}: CapturePhotoEditorModalProps) {
  return (
    <Modal
      opened={opened}
      onClose={onClose}
      fullScreen
      zIndex={300}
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
        <CapturePhotoEditorContent
          key={`${file.name}-${file.size}-${file.lastModified}`}
          file={file}
          initialParams={initialParams}
          onClose={onClose}
          onApply={onApply}
        />
      )}
    </Modal>
  );
}

const GROUP_ICONS: Record<(typeof CAPTURE_EDIT_GROUPS)[number]["id"], Icon> = {
  light: IconSun,
  color: IconPalette,
  detail: IconSparkles,
};

interface EditSliderProps {
  editKey: CaptureEditKey;
  label: string;
  resetLabel: string;
  value: number;
  disabled: boolean;
  onLive: (key: CaptureEditKey, value: number) => void;
  onCommit: (key: CaptureEditKey, value: number) => void;
}

/**
 * Slider whose fill starts at zero (bipolar ranges grow left or right from a
 * center tick), highlights the value once adjusted and resets on double click.
 */
function EditSlider({
  editKey,
  label,
  resetLabel,
  value,
  disabled,
  onLive,
  onCommit,
}: EditSliderProps) {
  const [min, max] = getCaptureEditRange(editKey);
  const span = max - min;
  const zeroAt = ((0 - min) / span) * 100;
  const valueAt = ((value - min) / span) * 100;
  const fillStart = Math.min(zeroAt, valueAt);
  const fillWidth = Math.abs(valueAt - zeroAt);
  const adjusted = value !== 0;

  return (
    <div onDoubleClick={() => adjusted && onCommit(editKey, 0)}>
      <div className="mb-1 flex min-h-7 items-center justify-between gap-2">
        <Text size="sm" component="span" fw={adjusted ? 600 : 400}>
          {label}
        </Text>
        <span className="flex items-center gap-1">
          <ActionIcon
            variant="subtle"
            color="gray"
            size="sm"
            aria-label={`${resetLabel}: ${label}`}
            disabled={disabled}
            onClick={() => onCommit(editKey, 0)}
            className={cn(!adjusted && "invisible")}
            tabIndex={adjusted ? 0 : -1}
          >
            <IconRotate size={14} aria-hidden />
          </ActionIcon>
          <span
            className={cn(
              "min-w-9 text-right text-xs tabular-nums",
              adjusted ? "text-accent font-semibold" : "text-muted",
            )}
          >
            {value > 0 ? `+${value}` : value}
          </span>
        </span>
      </div>
      <div className="relative">
        <Slider
          min={min}
          max={max}
          step={1}
          value={value}
          label={null}
          disabled={disabled}
          onChange={(next) => onLive(editKey, next)}
          onChangeEnd={(next) => onCommit(editKey, next)}
          thumbLabel={label}
          size="sm"
          styles={{
            bar: { backgroundColor: "transparent" },
            thumb: { zIndex: 2 },
          }}
        />
        <span
          aria-hidden
          className="bg-accent pointer-events-none absolute top-1/2 z-[1] h-1.5 -translate-y-1/2 rounded-full"
          style={{ left: `${fillStart}%`, width: `${fillWidth}%` }}
        />
        {min < 0 && (
          <span
            aria-hidden
            className="bg-line-strong pointer-events-none absolute top-1/2 h-3 w-px -translate-y-1/2"
            style={{ left: `${zeroAt}%` }}
          />
        )}
      </div>
    </div>
  );
}

type ContentProps = Omit<CapturePhotoEditorModalProps, "opened">;

function CapturePhotoEditorContent({
  file,
  initialParams,
  onClose,
  onApply,
}: ContentProps) {
  const { t } = useTranslation();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<CaptureEditRenderer | null>(null);
  const [start] = useState(() => normalizeCaptureEdit(initialParams));
  const paramsRef = useRef<CaptureEditParams>(start);
  const baseRef = useRef<CaptureEditParams>(start);

  const [params, setParams] = useState<CaptureEditParams>(start);
  const [past, setPast] = useState<CaptureEditParams[]>([]);
  const [future, setFuture] = useState<CaptureEditParams[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [comparing, setComparing] = useState(false);
  const [applying, setApplying] = useState(false);
  const [applyError, setApplyError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let disposeImage: (() => void) | null = null;

    void loadCaptureImage(file)
      .then((image) => {
        disposeImage = image.dispose;
        const canvas = canvasRef.current;
        if (cancelled || !canvas) return;

        const renderer = CaptureEditRenderer.create(
          canvas,
          image.source,
          image.width,
          image.height,
          CAPTURE_EDIT_PREVIEW_MAX,
        );
        if (!renderer) {
          setStatus("error");
          return;
        }
        rendererRef.current = renderer;
        renderer.render(paramsRef.current);
        setStatus("ready");
      })
      .catch(() => {
        if (!cancelled) setStatus("error");
      });

    return () => {
      cancelled = true;
      rendererRef.current?.dispose();
      rendererRef.current = null;
      disposeImage?.();
    };
  }, [file]);

  useEffect(() => {
    if (status !== "ready") return;

    const frame = requestAnimationFrame(() => {
      rendererRef.current?.render(comparing ? DEFAULT_CAPTURE_EDIT : params);
    });

    return () => cancelAnimationFrame(frame);
  }, [params, comparing, status]);

  const commit = useCallback((next: CaptureEditParams) => {
    paramsRef.current = next;
    setParams(next);
    if (areCaptureEditsEqual(next, baseRef.current)) return;

    const previous = baseRef.current;
    baseRef.current = next;
    setPast((current) => [...current, previous]);
    setFuture([]);
  }, []);

  const handleLive = (key: CaptureEditKey, value: number) => {
    const next = { ...paramsRef.current, [key]: value };
    paramsRef.current = next;
    setParams(next);
  };

  const handleUndo = () => {
    const previous = past[past.length - 1];
    if (!previous) return;

    setPast(past.slice(0, -1));
    setFuture((current) => [baseRef.current, ...current]);
    baseRef.current = previous;
    paramsRef.current = previous;
    setParams(previous);
  };

  const handleRedo = () => {
    const [next, ...rest] = future;
    if (!next) return;

    setFuture(rest);
    setPast((current) => [...current, baseRef.current]);
    baseRef.current = next;
    paramsRef.current = next;
    setParams(next);
  };

  const handleApply = async () => {
    setApplying(true);
    setApplyError(false);

    try {
      const current = paramsRef.current;
      const result = await exportCaptureEdit(file, current);
      onApply({
        file: result,
        params: current,
        isIdentity: isCaptureEditIdentity(current),
      });
    } catch {
      setApplyError(true);
      setApplying(false);
    }
  };

  const isIdentity = isCaptureEditIdentity(params);
  const activePreset = CAPTURE_EDIT_PRESETS.find((preset) =>
    areCaptureEditsEqual(params, withCapturePreset(preset)),
  );
  const compareProps = {
    onPointerDown: () => setComparing(true),
    onPointerUp: () => setComparing(false),
    onPointerLeave: () => setComparing(false),
    onPointerCancel: () => setComparing(false),
    onKeyDown: (event: React.KeyboardEvent) => {
      if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        setComparing(true);
      }
    },
    onKeyUp: () => setComparing(false),
    onBlur: () => setComparing(false),
  };

  return (
    <div className="bg-paper-1 text-foreground flex h-full min-h-0 flex-col">
      <header className="border-line flex shrink-0 flex-col gap-2 border-b px-3 py-2 sm:flex-row sm:items-center sm:px-4">
        <div
          data-slot="capture-edit-header-main"
          className="flex min-w-0 items-center gap-2 sm:flex-1"
        >
          <ActionIcon
            variant="subtle"
            color="gray"
            size="lg"
            onClick={onClose}
            aria-label={t("captures.edit.cancel")}
            disabled={applying}
          >
            <IconX size={20} aria-hidden />
          </ActionIcon>
          <div className="min-w-0 flex-1">
            <h2 className="m-0 flex min-w-0 flex-wrap items-center gap-2 text-base font-semibold">
              <span className="truncate">{t("captures.edit.title")}</span>
              {!isIdentity && (
                <Badge variant="light" size="sm" className="shrink-0">
                  {t("captures.edit.edited_badge")}
                </Badge>
              )}
            </h2>
            <p className="text-muted m-0 hidden truncate text-xs sm:block">
              {t("captures.edit.subtitle")}
            </p>
          </div>
          <ActionIcon
            variant="subtle"
            color="gray"
            size="lg"
            onClick={handleUndo}
            disabled={past.length === 0 || applying}
            aria-label={t("captures.edit.undo")}
          >
            <IconArrowBackUp size={20} aria-hidden />
          </ActionIcon>
          <ActionIcon
            variant="subtle"
            color="gray"
            size="lg"
            onClick={handleRedo}
            disabled={future.length === 0 || applying}
            aria-label={t("captures.edit.redo")}
          >
            <IconArrowForwardUp size={20} aria-hidden />
          </ActionIcon>
        </div>
        <div
          data-slot="capture-edit-actions"
          className="flex min-w-0 items-center gap-2 sm:shrink-0"
        >
          <Button
            variant="default"
            size="compact-md"
            leftSection={<IconEye size={16} aria-hidden />}
            disabled={status !== "ready" || isIdentity || applying}
            className="h-auto min-h-8 min-w-0 flex-1 touch-none select-none px-2 py-1 text-center leading-tight sm:flex-none sm:px-3"
            classNames={{
              label: "whitespace-normal text-center leading-tight",
            }}
            {...compareProps}
          >
            {t("captures.edit.compare")}
          </Button>
          <Button
            onClick={() => void handleApply()}
            loading={applying}
            disabled={status !== "ready"}
            className="h-auto min-h-8 min-w-0 flex-1 px-2 py-1 text-center leading-tight sm:flex-none sm:px-3"
            classNames={{
              label: "whitespace-normal text-center leading-tight",
            }}
          >
            {t("captures.edit.apply")}
          </Button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <div className="bg-paper-0 relative flex min-h-0 flex-1 items-center justify-center p-3 sm:p-6">
          <canvas
            ref={canvasRef}
            className={cn(
              "ring-line max-h-full max-w-full rounded-md object-contain shadow-lg ring-1",
              status !== "ready" && "invisible",
            )}
            aria-label={t("captures.edit.title")}
          />
          {status === "ready" && comparing && (
            <span className="bg-paper-3 text-foreground absolute left-4 top-4 rounded-sm px-2 py-1 text-xs font-semibold">
              {t("captures.edit.comparing")}
            </span>
          )}
          {status === "loading" && (
            <div className="text-muted absolute inset-0 grid place-items-center">
              <div className="flex items-center gap-2 text-sm">
                <Loader size="sm" />
                {t("captures.edit.loading")}
              </div>
            </div>
          )}
          {status === "error" && (
            <p
              role="alert"
              className="text-status-warning-text absolute inset-0 m-0 grid place-items-center px-6 text-center text-sm"
            >
              {t("captures.edit.loadFailed")}
            </p>
          )}
        </div>

        <aside className="border-line bg-paper-2 max-h-[46dvh] w-full shrink-0 overflow-y-auto border-t p-4 lg:max-h-none lg:w-[340px] lg:border-l lg:border-t-0">
          <section aria-labelledby="capture-edit-presets">
            <h3
              id="capture-edit-presets"
              className="text-muted m-0 mb-2 text-xs font-bold uppercase tracking-[0.08em]"
            >
              {t("captures.edit.presetsLabel")}
            </h3>
            <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0 lg:pb-0">
              {CAPTURE_EDIT_PRESETS.map((preset) => {
                const selected = activePreset?.id === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={selected}
                    disabled={applying}
                    onClick={() => commit(withCapturePreset(preset))}
                    className={cn(
                      "focus-visible:ring-focus min-h-9 shrink-0 rounded-full border px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 disabled:opacity-50",
                      selected
                        ? "border-accent bg-accent text-accent-contrast"
                        : "border-line-strong text-foreground [@media(hover:hover)]:hover:bg-paper-4",
                    )}
                  >
                    {t(`captures.edit.presets.${preset.id}`)}
                  </button>
                );
              })}
            </div>
          </section>

          {CAPTURE_EDIT_GROUPS.map((group) => (
            <section
              key={group.id}
              className="mt-5"
              aria-labelledby={`capture-edit-${group.id}`}
            >
              <h3
                id={`capture-edit-${group.id}`}
                className="text-muted m-0 mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.08em]"
              >
                {(() => {
                  const GroupIcon = GROUP_ICONS[group.id];
                  return <GroupIcon size={14} aria-hidden />;
                })()}
                {t(`captures.edit.groups.${group.id}`)}
              </h3>
              <div className="flex flex-col gap-4">
                {group.keys.map((key) => (
                  <EditSlider
                    key={key}
                    editKey={key}
                    label={t(`captures.edit.sliders.${key}`)}
                    resetLabel={t("captures.edit.resetSlider")}
                    value={params[key]}
                    disabled={applying}
                    onLive={handleLive}
                    onCommit={(k, v) => commit({ ...paramsRef.current, [k]: v })}
                  />
                ))}
              </div>
            </section>
          ))}

          <div className="bg-paper-2 sticky bottom-0 -mx-4 -mb-4 mt-6 flex flex-col gap-2 border-t border-line px-4 py-3">
            {applyError && (
              <p role="alert" className="text-status-warning-text m-0 text-sm">
                {t("captures.edit.exportFailed")}
              </p>
            )}
            <Button
              variant="default"
              onClick={() => commit({ ...DEFAULT_CAPTURE_EDIT })}
              disabled={isIdentity || applying}
            >
              {t("captures.edit.reset")}
            </Button>
          </div>
        </aside>
      </div>
    </div>
  );
}
