import { useMemo, useState } from "react";
import { arrayMove } from "@dnd-kit/sortable";
import {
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
import { getS3StoredUpload } from "#@/util/getServerStoredImages";
import { ProfileBannerCapturePicker } from "#@/components/profile/edit/ProfileBannerCapturePicker";
import { useUserProfile } from "#@/components/profile/hooks/useUserProfile";
import {
  PROFILE_BANNER_DESKTOP_SIZE,
  PROFILE_BANNER_MOBILE_SIZE,
} from "#@/components/profile/util/profileBannerLayout";
import { useCaptureShowcase } from "../hooks/useCaptureShowcase";
import { useUpdateShowcaseMutation } from "../hooks/useCaptureMutations";
import { useUserCaptures } from "../hooks/useUserCaptures";
import {
  getCaptureCropStyle,
  getCaptureImageUrl,
} from "../util/captureConstants";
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
 * Where the profile cover comes from. `featured` follows showcase slot #1,
 * `capture` is one picked capture (in the showcase or not), `none` leaves the
 * header to the uploaded banner, if any.
 */
type CoverMode = "featured" | "capture" | "none";

/**
 * The read resolves an explicit cover first, but the update gives the featured
 * capture precedence while `heroUsesAsCover` is on. Picking a cover from the
 * viewer can leave that flag stale, so the draft only starts in `featured` when
 * the featured capture really is the cover; otherwise saving would silently
 * replace the pick with capture #1. A flag with no explicit cover is not a
 * conflict, so it still follows the featured capture.
 */
function toDraftCover(showcase: CaptureShowcaseResponseDto): {
  mode: CoverMode;
  chosen: CaptureResponseDto | null;
} {
  const cover = showcase.coverCapture ?? null;
  const featuredCaptureId = showcase.slots[0]?.capture.id ?? null;
  const followsFeatured =
    showcase.heroUsesAsCover &&
    (cover === null ||
      featuredCaptureId === null ||
      featuredCaptureId === cover.id);

  if (followsFeatured) return { mode: "featured", chosen: null };
  if (cover) return { mode: "capture", chosen: cover };
  return { mode: "none", chosen: null };
}

/**
 * The profile header banner at the real ratio of the previewed device, so a
 * cover pick shows how it will be cropped before saving. It lives in the
 * "Profile cover" block, apart from the live preview, because it is not part
 * of the showcase layout.
 */
function EditorCoverStrip({
  capture,
  bannerSrc,
  mobile,
  emptyLabel,
}: {
  capture: CaptureResponseDto | null;
  bannerSrc: string | null;
  mobile: boolean;
  emptyLabel: string;
}) {
  const size = mobile
    ? PROFILE_BANNER_MOBILE_SIZE
    : PROFILE_BANNER_DESKTOP_SIZE;
  const captureSrc = capture
    ? getCaptureImageUrl(capture.imageUrl || capture.storageKey)
    : null;
  const hasImage = !!captureSrc || !!bannerSrc;

  return (
    <div
      data-testid={"showcase-editor-cover-strip"}
      className={cn(
        "relative overflow-hidden rounded-md",
        hasImage ? "bg-paper-3" : "border-line bg-paper-2 border border-dashed",
      )}
      style={{ aspectRatio: `${size.width} / ${size.height}` }}
    >
      {captureSrc ? (
        <img
          src={captureSrc}
          alt={""}
          style={getCaptureCropStyle(capture?.crop)}
          className={"absolute inset-0 h-full w-full"}
        />
      ) : bannerSrc ? (
        <img
          src={bannerSrc}
          alt={""}
          className={"absolute inset-0 h-full w-full object-cover"}
        />
      ) : (
        <p
          className={
            "text-muted absolute inset-0 m-0 grid place-items-center px-4 text-center text-xs"
          }
        >
          {emptyLabel}
        </p>
      )}
    </div>
  );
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
  const profileQuery = useUserProfile(userId);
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
  const [coverMode, setCoverMode] = useState<CoverMode>(initialCover.mode);
  /** Last picked capture; kept while another mode is active so it can return. */
  const [chosenCover, setChosenCover] = useState<CaptureResponseDto | null>(
    initialCover.chosen,
  );
  const [coverPickerOpened, setCoverPickerOpened] = useState(false);
  /** Whether the cover changed in this draft; see `handleSave`. */
  const [coverEdited, setCoverEdited] = useState(false);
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

  const effectiveCover =
    coverMode === "featured"
      ? (draftSlots[0]?.capture ?? null)
      : coverMode === "capture"
        ? chosenCover
        : null;
  const uploadedBanner = profileQuery.data?.banner;
  const uploadedBannerSrc = uploadedBanner
    ? getS3StoredUpload(
        `${uploadedBanner.filename}.${uploadedBanner.extension}`,
      )
    : null;
  const hasBannerVideo = !!profileQuery.data?.bannerVideo;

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

  const handleCoverModeChange = (value: string) => {
    if (value === "capture" && !chosenCover) {
      // Nothing picked yet: the mode switches once a capture is chosen.
      setCoverPickerOpened(true);
      return;
    }

    setCoverMode(value as CoverMode);
    setCoverEdited(true);
    markDirty();
  };

  const handlePickCover = (capture: CaptureResponseDto) => {
    setChosenCover(capture);
    setCoverMode("capture");
    setCoverPickerOpened(false);
    setCoverEdited(true);
    markDirty();
  };

  /** Slot shortcut: makes that capture the cover, or clears it when it is. */
  const handleToggleCoverSlot = (index: number) => {
    const capture = draftSlots[index]?.capture;
    if (!capture) return;

    if (effectiveCover?.id === capture.id) {
      setCoverMode("none");
    } else {
      setChosenCover(capture);
      setCoverMode("capture");
    }
    setCoverEdited(true);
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
    setCoverMode(cover.mode);
    setChosenCover(cover.chosen);
    setCoverEdited(false);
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

    /*
     * The update sets the cover whenever it is sent, so an untouched draft
     * leaves it out and cannot overwrite a cover changed elsewhere while the
     * editor was open. A stale server flag (normalized by `toDraftCover`) is
     * still written, or the server would hand the cover back to slot #1.
     */
    const serverFlagIsStale =
      initialShowcase.heroUsesAsCover !==
      (toDraftCover(initialShowcase).mode === "featured");
    const coverFields: Pick<
      UpdateShowcaseDto,
      "coverCaptureId" | "heroUsesAsCover"
    > =
      coverEdited || serverFlagIsStale
        ? {
            // While the cover follows the featured capture the server resolves
            // it to slot #1 on every save, so reordering keeps the two in step.
            coverCaptureId:
              coverMode === "capture"
                ? (chosenCover?.id ?? null)
                : coverMode === "featured"
                  ? (draftSlots[0]?.capture.id ?? null)
                  : null,
            heroUsesAsCover: coverMode === "featured",
          }
        : {};

    updateShowcase.mutate(
      {
        layout: safeLayout as unknown as UpdateShowcaseDto.layout,
        slots: draftSlots.map((slot) => ({
          captureId: slot.capture.id,
          crop: slot.crop,
        })),
        ...coverFields,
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
            const imageUrl = getCaptureImageUrl(
              capture.imageUrl || capture.storageKey,
            );
            const full =
              !selected && draftSlots.length >= CAPTURE_MAX_SHOWCASE_SLOTS;
            const gameName =
              capture.game?.name ?? t("captures.common.unknownGame");

            return (
              <button
                key={capture.id}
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
              "mt-3 flex flex-col gap-3",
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
              coverCaptureId={effectiveCover?.id ?? null}
              onToggleCoverSlot={handleToggleCoverSlot}
            />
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
          <section aria-labelledby={"showcase-editor-cover-title"}>
            <p
              id={"showcase-editor-cover-title"}
              className={
                "text-muted m-0 text-xs font-semibold uppercase tracking-wide"
              }
            >
              {t("captures.showcase.cover.title")}
            </p>
            <SegmentedControl
              className={"mt-2"}
              fullWidth
              size={"xs"}
              value={coverMode}
              onChange={handleCoverModeChange}
              aria-label={t("captures.showcase.cover.title")}
              data={[
                {
                  value: "featured",
                  label: t("captures.showcase.cover.modes.featured"),
                },
                {
                  value: "capture",
                  label: t("captures.showcase.cover.modes.capture"),
                },
                {
                  value: "none",
                  label: uploadedBannerSrc
                    ? t("captures.showcase.cover.modes.banner")
                    : t("captures.showcase.cover.modes.none"),
                },
              ]}
            />
            <div className={"mt-2"}>
              <EditorCoverStrip
                capture={effectiveCover}
                bannerSrc={coverMode === "none" ? uploadedBannerSrc : null}
                mobile={previewMode === "mobile"}
                emptyLabel={
                  coverMode === "featured"
                    ? t("captures.showcase.cover.emptyFeatured")
                    : t("captures.showcase.cover.empty")
                }
              />
            </div>
            {coverMode === "capture" && chosenCover ? (
              <div className={"mt-2 flex items-center gap-2"}>
                <p
                  className={
                    "text-foreground m-0 min-w-0 flex-1 truncate text-sm font-medium"
                  }
                >
                  {chosenCover.game?.name ?? t("captures.common.unknownGame")}
                </p>
                <Button
                  variant={"default"}
                  size={"xs"}
                  onClick={() => setCoverPickerOpened(true)}
                >
                  {t("captures.showcase.cover.change")}
                </Button>
              </div>
            ) : null}
            <p className={"text-muted m-0 mt-2 text-xs"}>
              {coverMode === "featured"
                ? t("captures.showcase.cover.hints.featured")
                : coverMode === "capture"
                  ? t("captures.showcase.cover.hints.capture")
                  : uploadedBannerSrc
                    ? t("captures.showcase.cover.hints.banner")
                    : t("captures.showcase.cover.hints.none")}
            </p>
            {hasBannerVideo && (
              <p className={"text-status-warning-text m-0 mt-1.5 text-xs"}>
                {t("captures.showcase.cover.videoNotice")}
              </p>
            )}
          </section>

          <section className={"border-line mt-4 border-t pt-4"}>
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

      <Modal
        opened={coverPickerOpened}
        onClose={() => setCoverPickerOpened(false)}
        title={t("captures.showcase.cover.pickerTitle")}
        size={"lg"}
        centered
      >
        <ProfileBannerCapturePicker
          userId={userId}
          selectedCaptureId={chosenCover?.id ?? null}
          onSelect={handlePickCover}
        />
      </Modal>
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
