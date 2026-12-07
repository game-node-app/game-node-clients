import { useMemo, useState } from "react";
import { arrayMove } from "@dnd-kit/sortable";
import {
  ActionIcon,
  Button,
  Loader,
  SegmentedControl,
  Skeleton,
  Switch,
  TextInput,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import {
  IconCheck,
  IconCrown,
  IconDeviceDesktop,
  IconDeviceMobile,
  IconLock,
  IconPhoto,
  IconSearch,
  IconStar,
  IconStarFilled,
  IconX,
} from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import type {
  CaptureCropDto,
  CaptureResponseDto,
  CaptureShowcaseResponseDto,
  ShowcaseSlotResponseDto,
  UpdateShowcaseDto,
} from "@repo/wrapper/server";
import { cn, Modal } from "#@/util";
import { useCaptureShowcase } from "../hooks/useCaptureShowcase";
import { useUpdateShowcaseMutation } from "../hooks/useCaptureMutations";
import { useUserCaptures } from "../hooks/useUserCaptures";
import { getCaptureImageUrl } from "../util/captureConstants";
import {
  CAPTURE_MAX_SHOWCASE_SLOTS,
  CAPTURE_SHOWCASE_LAYOUTS,
  SUPPORTER_ONLY_LAYOUTS,
  type CaptureShowcaseLayoutValue,
} from "../util/captureConstants";
import { CaptureShowcaseGrid } from "./CaptureShowcaseGrid";

const LAYOUT_LABEL_KEYS = {
  mosaic: "captures.showcase.layouts.mosaic",
  panorama: "captures.showcase.layouts.panorama",
  film: "captures.showcase.layouts.film",
  grid: "captures.showcase.layouts.grid",
  collage: "captures.showcase.layouts.collage",
  ultrawide: "captures.showcase.layouts.ultrawide",
} as const;

const MOMENT_LABEL_KEYS = {
  landscape: "captures.moments.landscape",
  boss: "captures.moments.boss",
  photo_mode: "captures.moments.photo_mode",
  build: "captures.moments.build",
  achievement: "captures.moments.achievement",
  funny: "captures.moments.funny",
  endgame: "captures.moments.endgame",
} as const;

export interface CaptureShowcaseEditorModalProps {
  opened: boolean;
  onClose: () => void;
  userId: string;
  /**
   * Opens the W5 crop surface. The editor keeps the slot order and hands back
   * an `onConfirm` that stores the crop in the draft (saved with the showcase).
   */
  onRequestCrop?: (
    capture: CaptureResponseDto,
    slotIndex: number,
    currentCrop: CaptureCropDto | null,
    onConfirm: (crop: CaptureCropDto) => void,
  ) => void;
}

interface DraftSlot {
  capture: CaptureResponseDto;
  crop: CaptureCropDto | null;
}

function toDraftSlots(showcase: CaptureShowcaseResponseDto): DraftSlot[] {
  return showcase.slots.map((slot) => ({
    capture: slot.capture,
    crop: slot.crop ?? null,
  }));
}

function toLayout(
  showcase: CaptureShowcaseResponseDto,
): CaptureShowcaseLayoutValue {
  const serverLayout = showcase.layout as unknown as CaptureShowcaseLayoutValue;

  if (!showcase.isSupporter && SUPPORTER_ONLY_LAYOUTS.has(serverLayout)) {
    return "mosaic";
  }

  return serverLayout;
}

/**
 * The read resolves an explicit cover first, but the update gives the featured
 * capture precedence while `heroUsesAsCover` is on. Picking a cover from the
 * viewer can leave that flag stale, so the draft keeps the switch on only when
 * the featured capture really is the cover; otherwise saving would silently
 * replace the pick with capture #1.
 */
function toDraftCover(showcase: CaptureShowcaseResponseDto): {
  coverCaptureId: string | null;
  heroUsesAsCover: boolean;
} {
  const coverCaptureId = showcase.coverCapture?.id ?? null;
  const featuredCaptureId = showcase.slots[0]?.capture.id ?? null;

  return {
    coverCaptureId,
    heroUsesAsCover:
      showcase.heroUsesAsCover &&
      (featuredCaptureId === null || featuredCaptureId === coverCaptureId),
  };
}

/** Miniature CSS wireframe used by the layout picker. */
function LayoutWireframe({ layout }: { layout: CaptureShowcaseLayoutValue }) {
  const cell = "bg-paper-4 block rounded-[2px]";

  if (layout === "mosaic") {
    return (
      <span className={"flex h-full w-full flex-col gap-0.5"}>
        <span className={"flex h-8 w-full gap-0.5"}>
          <span className={cn(cell, "w-2/3")} />
          <span className={"flex w-1/3 flex-col gap-0.5"}>
            <span className={cn(cell, "flex-1")} />
            <span className={cn(cell, "flex-1")} />
          </span>
        </span>
        <span className={"grid grid-cols-4 gap-0.5"}>
          {[0, 1, 2, 3].map((index) => (
            <span key={index} className={cn(cell, "h-2")} />
          ))}
        </span>
      </span>
    );
  }

  if (layout === "panorama") {
    return (
      <span className={"flex h-full w-full flex-col gap-0.5"}>
        <span className={cn(cell, "h-5 w-full")} />
        <span className={"grid grid-cols-3 gap-0.5"}>
          {[0, 1, 2].map((index) => (
            <span key={index} className={cn(cell, "h-3")} />
          ))}
        </span>
      </span>
    );
  }

  if (layout === "film") {
    return (
      <span className={"grid h-full w-full grid-cols-3 gap-0.5"}>
        {[0, 1, 2].map((index) => (
          <span key={index} className={cn(cell, "h-full")} />
        ))}
      </span>
    );
  }

  if (layout === "grid") {
    return (
      <span className={"grid h-full w-full grid-cols-3 grid-rows-2 gap-0.5"}>
        {[0, 1, 2, 3, 4, 5].map((index) => (
          <span key={index} className={cn(cell, "h-full")} />
        ))}
      </span>
    );
  }

  if (layout === "collage") {
    return (
      <span className={"flex h-full w-full gap-0.5"}>
        <span className={cn(cell, "w-1/2")} />
        <span className={"flex w-1/2 flex-col gap-0.5"}>
          <span className={cn(cell, "flex-1")} />
          <span className={"flex flex-1 gap-0.5"}>
            <span className={cn(cell, "flex-1")} />
            <span className={cn(cell, "flex-1")} />
          </span>
        </span>
      </span>
    );
  }

  return (
    <span className={"flex h-full w-full flex-col gap-0.5"}>
      <span className={cn(cell, "h-6 w-full")} />
      <span className={"grid grid-cols-4 gap-0.5"}>
        {[0, 1, 2, 3].map((index) => (
          <span key={index} className={cn(cell, "h-2")} />
        ))}
      </span>
    </span>
  );
}

function LayoutOption({
  value,
  active,
  locked,
  onSelect,
}: {
  value: CaptureShowcaseLayoutValue;
  active: boolean;
  locked: boolean;
  onSelect: (value: CaptureShowcaseLayoutValue) => void;
}) {
  const { t } = useTranslation();

  return (
    <button
      type={"button"}
      aria-pressed={active}
      onClick={() => onSelect(value)}
      className={cn(
        "border-line bg-paper-2 hover:border-line-strong focus-visible:ring-focus flex flex-col gap-1.5 rounded-md border p-1.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2",
        active && "border-brand ring-brand/30 ring-1",
      )}
    >
      <span
        className={
          "bg-paper-3 flex h-12 w-full items-center justify-center overflow-hidden rounded-md px-1"
        }
      >
        <LayoutWireframe layout={value} />
      </span>
      <span className={"flex min-w-0 items-center justify-between gap-1"}>
        <span
          className={cn(
            "truncate text-xs font-medium",
            active ? "text-brand-4" : "text-foreground",
          )}
        >
          {t(LAYOUT_LABEL_KEYS[value])}
        </span>
        {locked && (
          <span
            className={
              "bg-premium/15 text-premium-text inline-flex shrink-0 items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-semibold"
            }
          >
            <IconLock size={10} aria-hidden />
            {t("captures.common.supporter")}
          </span>
        )}
      </span>
    </button>
  );
}

function SwitchRow({
  label,
  hint,
  checked,
  premium,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  premium?: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className={"flex items-start justify-between gap-3"}>
      <div className={"min-w-0"}>
        <p
          className={
            "text-foreground m-0 flex items-center gap-1 text-sm font-medium"
          }
        >
          {label}
          {premium && (
            <IconCrown
              size={13}
              className={"text-premium-text shrink-0"}
              aria-hidden
            />
          )}
        </p>
        <p className={"text-muted m-0 mt-0.5 text-xs"}>{hint}</p>
      </div>
      <Switch
        size={"sm"}
        color={"brand"}
        checked={checked}
        onChange={(event) => onChange(event.currentTarget.checked)}
        aria-label={label}
      />
    </div>
  );
}

interface CaptureShowcaseEditorContentProps {
  userId: string;
  initialShowcase: CaptureShowcaseResponseDto;
  onClose: () => void;
  onRequestCrop?: CaptureShowcaseEditorModalProps["onRequestCrop"];
}

/**
 * Draft-aware editor body. It mounts only while the modal is open (see the
 * shell below), so the draft starts from the last server showcase and resets
 * naturally when the modal closes.
 */
function CaptureShowcaseEditorContent({
  userId,
  initialShowcase,
  onClose,
  onRequestCrop,
}: CaptureShowcaseEditorContentProps) {
  const { t } = useTranslation();
  const capturesQuery = useUserCaptures({ userId, limit: 60 });
  const updateShowcase = useUpdateShowcaseMutation();
  const isSupporter = initialShowcase.isSupporter;
  const initialCover = toDraftCover(initialShowcase);

  const [layout, setLayout] = useState<CaptureShowcaseLayoutValue>(() =>
    toLayout(initialShowcase),
  );
  const [draftSlots, setDraftSlots] = useState<DraftSlot[]>(() =>
    toDraftSlots(initialShowcase),
  );
  const [heroCaption, setHeroCaption] = useState(
    initialShowcase.heroCaptionOverride ?? "",
  );
  const [heroUsesAsCover, setHeroUsesAsCover] = useState(
    initialCover.heroUsesAsCover,
  );
  /**
   * Explicit cover pick. The draft keeps it next to the switch so the star can
   * turn "Featured becomes profile cover" off and the choice survives saving.
   */
  const [coverCaptureId, setCoverCaptureId] = useState<string | null>(
    initialCover.coverCaptureId,
  );
  const [dailyRotation, setDailyRotation] = useState(
    isSupporter && initialShowcase.dailyRotation,
  );
  const [previewMode, setPreviewMode] = useState<"desktop" | "mobile">(
    "desktop",
  );
  const [search, setSearch] = useState("");
  const [dirty, setDirty] = useState(false);

  const usedSlots = draftSlots.length;

  const allCaptures = useMemo(
    () => capturesQuery.data?.pages.flatMap((page) => page.data) ?? [],
    [capturesQuery.data],
  );

  const filteredCaptures = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return allCaptures;

    return allCaptures.filter((capture) => {
      const game = capture.game?.name?.toLowerCase() ?? "";
      const caption = capture.caption?.toLowerCase() ?? "";
      const moments = capture.moments.map((moment) =>
        t(MOMENT_LABEL_KEYS[moment]).toLowerCase(),
      );

      return (
        game.includes(query) ||
        caption.includes(query) ||
        moments.some((moment) => moment.includes(query))
      );
    });
  }, [allCaptures, search, t]);

  const selectedIds = useMemo(
    () => new Set(draftSlots.map((slot) => slot.capture.id)),
    [draftSlots],
  );

  // The switch means "cover = featured capture", so it wins while checked.
  const effectiveCoverId = heroUsesAsCover
    ? (draftSlots[0]?.capture.id ?? coverCaptureId)
    : coverCaptureId;

  const gridSlots = useMemo<ShowcaseSlotResponseDto[]>(
    () =>
      draftSlots.map((slot, position) => ({
        position,
        capture: slot.capture,
        crop: slot.crop,
      })),
    [draftSlots],
  );

  const markDirty = () => setDirty(true);

  const toggleCapture = (capture: CaptureResponseDto) => {
    if (selectedIds.has(capture.id)) {
      setDraftSlots((previous) =>
        previous.filter((slot) => slot.capture.id !== capture.id),
      );
      markDirty();
      return;
    }

    if (draftSlots.length >= CAPTURE_MAX_SHOWCASE_SLOTS) return;

    setDraftSlots((previous) => [
      ...previous,
      { capture, crop: capture.crop ?? null },
    ]);
    markDirty();
  };

  const handleSelectLayout = (value: CaptureShowcaseLayoutValue) => {
    if (SUPPORTER_ONLY_LAYOUTS.has(value) && !isSupporter) {
      notifications.show({
        message: t("captures.showcase.supporterLayoutHint"),
      });
      return;
    }

    setLayout(value);
    markDirty();
  };

  const handleRotationChange = (checked: boolean) => {
    if (!isSupporter) {
      notifications.show({
        message: t("captures.showcase.supporterLayoutHint"),
      });
      return;
    }

    setDailyRotation(checked);
    markDirty();
  };

  /**
   * Picker star: any capture can be the profile cover, even one that is not a
   * showcase slot. Picking one turns the featured switch off so saving cannot
   * override the choice with capture #1.
   */
  const handleToggleCover = (capture: CaptureResponseDto) => {
    setCoverCaptureId(effectiveCoverId === capture.id ? null : capture.id);
    setHeroUsesAsCover(false);
    markDirty();
  };

  const handleCropSlot = (index: number) => {
    const slot = draftSlots[index];
    if (!slot || !onRequestCrop) return;

    onRequestCrop(slot.capture, index, slot.crop, (crop) => {
      setDraftSlots((previous) =>
        previous.map((entry, entryIndex) =>
          entryIndex === index ? { ...entry, crop } : entry,
        ),
      );
      markDirty();
    });
  };

  const handleRemoveSlot = (index: number) => {
    setDraftSlots((previous) =>
      previous.filter((_, entryIndex) => entryIndex !== index),
    );
    markDirty();
  };

  const handleMoveSlot = (fromIndex: number, toIndex: number) => {
    setDraftSlots((previous) => {
      if (
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= previous.length ||
        toIndex >= previous.length
      ) {
        return previous;
      }

      return arrayMove(previous, fromIndex, toIndex);
    });
    markDirty();
  };

  const resetDraft = () => {
    const cover = toDraftCover(initialShowcase);
    setLayout(toLayout(initialShowcase));
    setDraftSlots(toDraftSlots(initialShowcase));
    setHeroCaption(initialShowcase.heroCaptionOverride ?? "");
    setHeroUsesAsCover(cover.heroUsesAsCover);
    setCoverCaptureId(cover.coverCaptureId);
    setDailyRotation(isSupporter && initialShowcase.dailyRotation);
    setDirty(false);
  };

  const handleDiscard = () => {
    resetDraft();
    onClose();
  };

  const handleSave = () => {
    const safeLayout =
      !isSupporter && SUPPORTER_ONLY_LAYOUTS.has(layout) ? "mosaic" : layout;

    updateShowcase.mutate(
      {
        layout: safeLayout as unknown as UpdateShowcaseDto.layout,
        slots: draftSlots.map((slot) => ({
          captureId: slot.capture.id,
          crop: slot.crop,
        })),
        // The server replaces this with capture #1 while the featured switch is
        // on, which keeps "The cover uses capture #1" true after saving.
        coverCaptureId,
        heroUsesAsCover,
        dailyRotation: isSupporter ? dailyRotation : false,
        heroCaptionOverride: heroCaption.trim() ? heroCaption.trim() : null,
      },
      {
        onSuccess: () => {
          notifications.show({
            message: t("captures.showcase.saveSuccess"),
          });
          setDirty(false);
          onClose();
        },
      },
    );
  };

  const statusText = dirty
    ? t("captures.showcase.unsavedCount", {
        used: usedSlots,
        total: CAPTURE_MAX_SHOWCASE_SLOTS,
      })
    : t("captures.showcase.savedCount", {
        used: usedSlots,
        total: CAPTURE_MAX_SHOWCASE_SLOTS,
      });

  const pickerContent = capturesQuery.isPending ? (
    <div className={"mt-2 grid grid-cols-3 gap-1.5"}>
      {Array.from({ length: 9 }, (_, index) => (
        <Skeleton key={index} className={"aspect-square rounded-md"} />
      ))}
    </div>
  ) : capturesQuery.isError && allCaptures.length === 0 ? (
    <div className={"mt-2 flex flex-col items-start gap-2"}>
      <p className={"text-muted m-0 text-xs"}>{t("common.error")}</p>
      <Button
        variant={"default"}
        size={"xs"}
        loading={capturesQuery.isFetching}
        onClick={() => void capturesQuery.refetch()}
      >
        {t("actions.retry")}
      </Button>
    </div>
  ) : (
    <>
      <p className={"text-muted m-0 mt-1 text-xs"}>
        {t("captures.showcase.coverPickerHint")}
      </p>
      {/* A failed background refresh must not hide the cached captures. */}
      {capturesQuery.isError && (
        <div className={"mt-2 flex items-center justify-between gap-2"}>
          <p className={"text-muted m-0 text-xs"}>
            {t("captures.showcase.pickerRefreshFailed")}
          </p>
          <Button
            variant={"subtle"}
            size={"xs"}
            loading={capturesQuery.isFetching}
            onClick={() => void capturesQuery.refetch()}
          >
            {t("actions.retry")}
          </Button>
        </div>
      )}
      {filteredCaptures.length === 0 ? (
        <p className={"text-muted m-0 mt-2 text-xs"}>{t("common.noResults")}</p>
      ) : (
        <div className={"mt-2 grid grid-cols-3 gap-1.5"}>
          {filteredCaptures.map((capture) => {
            const selected = selectedIds.has(capture.id);
            const isCover = effectiveCoverId === capture.id;
            const imageUrl = getCaptureImageUrl(
              capture.imageUrl || capture.storageKey,
            );
            const full =
              !selected && draftSlots.length >= CAPTURE_MAX_SHOWCASE_SLOTS;
            const gameName =
              capture.game?.name ?? t("captures.common.unknownGame");

            return (
              <div key={capture.id} className={"relative"}>
                <button
                  type={"button"}
                  aria-pressed={selected}
                  aria-label={gameName}
                  title={gameName}
                  onClick={() => toggleCapture(capture)}
                  className={cn(
                    "border-line bg-paper-3 focus-visible:ring-focus relative block aspect-square w-full overflow-hidden rounded-md border focus-visible:outline-none focus-visible:ring-2",
                    selected &&
                      "ring-brand ring-offset-paper-0 ring-2 ring-offset-2",
                    full && "opacity-40",
                  )}
                >
                  {imageUrl ? (
                    <img
                      src={imageUrl}
                      alt={""}
                      loading={"lazy"}
                      decoding={"async"}
                      className={"h-full w-full object-cover"}
                    />
                  ) : (
                    <span
                      className={
                        "text-muted grid h-full w-full place-items-center"
                      }
                    >
                      <IconPhoto size={16} aria-hidden />
                    </span>
                  )}
                  {selected && (
                    <span
                      className={
                        "bg-brand text-on-brand absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full"
                      }
                    >
                      <IconCheck size={12} stroke={3} aria-hidden />
                    </span>
                  )}
                </button>
                <ActionIcon
                  size={"sm"}
                  radius={"xl"}
                  variant={isCover ? "filled" : "default"}
                  color={isCover ? "brand" : undefined}
                  aria-pressed={isCover}
                  aria-label={`${t("captures.cover.setAsCover")}: ${gameName}`}
                  title={t("captures.cover.setAsCover")}
                  onClick={() => handleToggleCover(capture)}
                  className={
                    "border-line absolute bottom-1 left-1 border shadow-sm"
                  }
                >
                  {isCover ? (
                    <IconStarFilled size={14} aria-hidden />
                  ) : (
                    <IconStar size={14} aria-hidden />
                  )}
                </ActionIcon>
              </div>
            );
          })}
        </div>
      )}
      {capturesQuery.hasNextPage && (
        <Button
          className={"mt-2 w-full"}
          variant={"default"}
          size={"xs"}
          loading={capturesQuery.isFetchingNextPage}
          onClick={() => void capturesQuery.fetchNextPage()}
        >
          {t("actions.showMore")}
        </Button>
      )}
    </>
  );

  return (
    <div className={"flex min-h-0 flex-1 flex-col"}>
      <div
        className={
          "border-line flex flex-wrap items-center gap-2 border-b px-3 py-2.5 sm:px-4"
        }
      >
        <button
          type={"button"}
          onClick={onClose}
          aria-label={t("captures.common.close")}
          className={
            "border-line bg-paper-2 text-muted hover:text-foreground focus-visible:ring-focus grid h-8 w-8 shrink-0 place-items-center rounded-md border transition-colors focus-visible:outline-none focus-visible:ring-2"
          }
        >
          <IconX size={16} aria-hidden />
        </button>
        <div className={"min-w-0 flex-1"}>
          <p
            className={
              "text-foreground m-0 truncate text-sm font-semibold sm:text-base"
            }
          >
            {t("captures.showcase.editorTitle")}
          </p>
          <p className={"text-muted m-0 mt-0.5 truncate text-xs"}>
            {statusText}
          </p>
        </div>
        <SegmentedControl
          value={previewMode}
          onChange={(value) =>
            setPreviewMode(value === "mobile" ? "mobile" : "desktop")
          }
          size={"xs"}
          data={[
            {
              value: "desktop",
              label: (
                <span className={"flex items-center gap-1"}>
                  <IconDeviceDesktop size={14} aria-hidden />
                  <span className={"hidden sm:inline"}>
                    {t("captures.showcase.previewDesktop")}
                  </span>
                </span>
              ),
            },
            {
              value: "mobile",
              label: (
                <span className={"flex items-center gap-1"}>
                  <IconDeviceMobile size={14} aria-hidden />
                  <span className={"hidden sm:inline"}>
                    {t("captures.showcase.previewMobile")}
                  </span>
                </span>
              ),
            },
          ]}
        />
        <Button
          variant={"default"}
          size={"sm"}
          onClick={handleDiscard}
          disabled={!dirty}
        >
          {t("captures.showcase.discard")}
        </Button>
        <Button
          color={"brand"}
          size={"sm"}
          onClick={handleSave}
          loading={updateShowcase.isPending}
          disabled={!dirty}
        >
          {t("captures.showcase.saveShowcase")}
        </Button>
      </div>

      <div
        className={
          "flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden"
        }
      >
        <div className={"min-w-0 flex-1 p-3 sm:p-5 lg:overflow-y-auto"}>
          <p className={"text-muted m-0 text-xs"}>
            <span className={"text-foreground font-semibold"}>
              {t("captures.showcase.livePreview")}
            </span>
            {" · "}
            {t("captures.showcase.livePreviewHint")}
          </p>

          <div
            className={cn(
              "mt-3",
              previewMode === "mobile" && "mx-auto w-full max-w-[390px]",
            )}
          >
            <CaptureShowcaseGrid
              layout={layout}
              slots={gridSlots}
              heroCaptionOverride={heroCaption}
              isOwner
              previewMode={previewMode}
              editable
              onCropSlot={onRequestCrop ? handleCropSlot : undefined}
              onRemoveSlot={handleRemoveSlot}
              onMoveSlot={handleMoveSlot}
            />
          </div>

          <div
            className={
              "border-line bg-paper-2 text-muted mt-4 rounded-md border p-3 text-xs"
            }
          >
            {t("captures.showcase.coverTip")}
          </div>

          <div className={"mt-3"}>
            <TextInput
              label={t("captures.showcase.featuredCaption")}
              placeholder={t("captures.showcase.featuredCaptionPlaceholder")}
              value={heroCaption}
              maxLength={280}
              disabled={usedSlots === 0}
              onChange={(event) => {
                setHeroCaption(event.currentTarget.value);
                markDirty();
              }}
            />
          </div>
        </div>

        <aside
          className={
            "border-line w-full shrink-0 border-t p-3 sm:p-4 lg:w-[360px] lg:overflow-y-auto lg:border-l lg:border-t-0"
          }
        >
          <section>
            <p
              className={
                "text-muted m-0 text-xs font-semibold uppercase tracking-wide"
              }
            >
              {t("captures.showcase.layoutLabel")}
            </p>
            <div className={"mt-2 grid grid-cols-2 gap-2"}>
              {CAPTURE_SHOWCASE_LAYOUTS.map((value) => (
                <LayoutOption
                  key={value}
                  value={value}
                  active={layout === value}
                  locked={!isSupporter && SUPPORTER_ONLY_LAYOUTS.has(value)}
                  onSelect={handleSelectLayout}
                />
              ))}
            </div>
            <p className={"text-muted m-0 mt-2 text-xs"}>
              {t("captures.showcase.supporterLayoutHint")}
            </p>
          </section>

          <section className={"border-line mt-4 border-t pt-4"}>
            <p
              className={
                "text-foreground m-0 flex items-center justify-between gap-2 text-sm font-semibold"
              }
            >
              <span>
                {t("captures.showcase.yourCaptures", {
                  count: allCaptures.length,
                })}
              </span>
              <span
                className={cn(
                  "text-xs font-medium tabular-nums",
                  usedSlots >= CAPTURE_MAX_SHOWCASE_SLOTS
                    ? "text-status-warning-text"
                    : "text-muted",
                )}
              >
                {t("captures.showcase.slotsCount", {
                  used: usedSlots,
                  total: CAPTURE_MAX_SHOWCASE_SLOTS,
                })}
              </span>
            </p>
            <TextInput
              className={"mt-2"}
              leftSection={<IconSearch size={14} aria-hidden />}
              placeholder={t("captures.showcase.searchPlaceholder")}
              value={search}
              onChange={(event) => setSearch(event.currentTarget.value)}
              aria-label={t("captures.showcase.searchPlaceholder")}
            />
            {pickerContent}
          </section>

          <section className={"border-line mt-4 border-t pt-4"}>
            <p
              className={
                "text-muted m-0 text-xs font-semibold uppercase tracking-wide"
              }
            >
              {t("captures.showcase.optionsLabel")}
            </p>
            <div className={"mt-3 flex flex-col gap-3"}>
              <SwitchRow
                label={t("captures.showcase.heroAsCover")}
                hint={t("captures.showcase.heroAsCoverHint")}
                checked={heroUsesAsCover}
                onChange={(checked) => {
                  setHeroUsesAsCover(checked);
                  markDirty();
                }}
              />
              <SwitchRow
                label={t("captures.showcase.dailyRotation")}
                hint={t("captures.showcase.dailyRotationHint")}
                checked={isSupporter && dailyRotation}
                premium={!isSupporter}
                onChange={handleRotationChange}
              />
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}

/**
 * W5 showcase editor: live preview with drag/arrow reordering and per-slot
 * crop/remove, layout picker with supporter locks, capture picker and the
 * cover/rotation options. Saving goes through `useUpdateShowcaseMutation`.
 */
export function CaptureShowcaseEditorModal({
  opened,
  onClose,
  userId,
  onRequestCrop,
}: CaptureShowcaseEditorModalProps) {
  const { t } = useTranslation();
  const showcase = useCaptureShowcase(userId, { enabled: opened });

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      size={"100%"}
      padding={0}
      centered
      fullScreen
      withCloseButton={false}
      closeOnClickOutside={false}
      classNames={{
        content: "overflow-hidden h-[100dvh]",
        body: "flex h-full min-h-0 flex-col p-0",
      }}
      aria-label={t("captures.showcase.editorTitle")}
    >
      {showcase.data ? (
        <CaptureShowcaseEditorContent
          userId={userId}
          initialShowcase={showcase.data}
          onClose={onClose}
          onRequestCrop={onRequestCrop}
        />
      ) : (
        <div
          className={
            "flex flex-1 flex-col items-center justify-center gap-3 p-8"
          }
        >
          {showcase.isError ? (
            <>
              <p className={"text-muted m-0 text-sm"}>{t("common.error")}</p>
              <Button
                variant={"default"}
                size={"sm"}
                onClick={() => showcase.refetch()}
              >
                {t("actions.retry")}
              </Button>
            </>
          ) : (
            <Loader size={"sm"} />
          )}
        </div>
      )}
    </Modal>
  );
}
