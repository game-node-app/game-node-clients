import { useEffect, useMemo, useState } from "react";
import { Button, Switch } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { CaptureResponseDto } from "@repo/wrapper/server";
import { Modal, cn, type BaseModalProps } from "#@/util";
import {
  getCaptureCropStyle,
  getCaptureImageUrl,
} from "#@/components/captures/util/captureConstants";

export interface PostPrivacyReviewModalProps extends BaseModalProps {
  captures: CaptureResponseDto[];
  /** A text-only post can still publish when every capture is switched off. */
  hasText?: boolean;
  onConfirm: (includedIds: string[]) => void;
  loading?: boolean;
}

const SWITCH_ID_PREFIX = "post-privacy-switch";

export function PostPrivacyReviewModal({
  opened,
  onClose,
  captures,
  hasText = false,
  onConfirm,
  loading = false,
}: PostPrivacyReviewModalProps) {
  const { t } = useTranslation();
  const captureKey = captures.map((capture) => capture.id).join(",");
  const [included, setIncluded] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!opened) return;
    // Reset every switch to on whenever the dialog opens with a new set.
    setIncluded(
      Object.fromEntries(captures.map((capture) => [capture.id, true])),
    );
    // oxlint-disable-next-line react/exhaustive-deps -- keyed by open state and capture set
  }, [opened, captureKey]);

  const includedIds = useMemo(
    () => captures.filter((capture) => included[capture.id] !== false).map((capture) => capture.id),
    [captures, included],
  );
  const includedCount = includedIds.length;
  const canConfirm = includedCount > 0 || hasText;
  const title =
    captures.length === 1
      ? t("feed.privacy.titleOne")
      : t("feed.privacy.titleMany");
  const confirmLabel =
    includedCount === 0
      ? t("feed.composer.publish")
      : includedCount === 1
        ? t("feed.privacy.confirmOne")
        : t("feed.privacy.confirmMany", { count: includedCount });
  const safeClose = () => {
    if (loading) return;
    onClose();
  };

  // While the publish request is in flight, Escape must not dismiss the
  // dialog underneath (Ionic overlays also listen on the document).
  useEffect(() => {
    if (!opened || !loading || typeof document === "undefined") return;
    const blockEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    document.addEventListener("keydown", blockEscape, true);
    return () => document.removeEventListener("keydown", blockEscape, true);
  }, [opened, loading]);

  return (
    <Modal
      opened={opened}
      onClose={safeClose}
      preventDismiss={loading}
      closeOnEscape={!loading}
      closeOnClickOutside={!loading}
      withCloseButton={false}
      padding={24}
      centered
      size={620}
      dialogLabel={title}
      // Mantine drops the top padding below its header, which is hidden here.
      classNames={{ body: "pt-6" }}
    >
      <div
        // Full-screen on native, without a header: keep the title off the notch.
        className={"flex flex-col gap-4 pt-[var(--ion-safe-area-top,0px)]"}
        data-slot={"post-privacy-review"}
      >
        <header className={"flex flex-col gap-1"}>
          <h2 className={"text-foreground m-0 text-lg font-semibold leading-6"}>
            {title}
          </h2>
          <p className={"text-muted m-0 text-sm leading-5"}>
            {t("feed.privacy.subtitle")}
          </p>
        </header>

        <div className={"flex flex-col gap-2"}>
          {captures.map((capture) => {
            const isIncluded = included[capture.id] !== false;
            const switchId = `${SWITCH_ID_PREFIX}-${capture.id}`;
            const outcomeId = `${switchId}-outcome`;
            const isPrivate =
              capture.visibility === CaptureResponseDto.visibility.PRIVATE;
            const visibilityLabel = isPrivate
              ? t("feed.privacy.private")
              : t("feed.privacy.followers");
            const usageCount = capture.postUsages?.length ?? 0;
            const usageLabel =
              usageCount === 1
                ? t("feed.privacy.usedOne")
                : usageCount > 1
                  ? t("feed.privacy.usedMany", { count: usageCount })
                  : null;
            const captureTitle =
              [capture.game?.name, capture.caption?.trim()]
                .filter(Boolean)
                .join(" · ") || t("captures.common.unknownGame");
            const imageSource = getCaptureImageUrl(
              capture.imageUrl || capture.storageKey,
            );

            return (
              <div
                key={capture.id}
                data-slot={"post-privacy-row"}
                data-capture-id={capture.id}
                className={
                  "border-line bg-paper-2 flex flex-wrap items-center gap-3 rounded-lg border p-3 sm:flex-nowrap"
                }
              >
                <span className={"bg-paper-3 block h-[68px] w-[120px] shrink-0 overflow-hidden rounded-md"}>
                  {imageSource ? (
                    <img
                      src={imageSource}
                      alt={""}
                      aria-hidden
                      loading={"lazy"}
                      decoding={"async"}
                      className={"block h-full w-full object-cover"}
                      style={getCaptureCropStyle(capture.crop)}
                    />
                  ) : null}
                </span>
                <div className={"min-w-0 flex-1"}>
                  <p
                    className={"text-foreground m-0 truncate text-sm font-semibold"}
                  >
                    {captureTitle}
                  </p>
                  <p className={"text-muted m-0 mt-0.5 text-xs"}>
                    {[visibilityLabel, usageLabel].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <div className={"flex w-full items-center gap-2 sm:w-auto sm:shrink-0"}>
                  <Switch
                    id={switchId}
                    color={"brand"}
                    size={"sm"}
                    className={"sm:order-1"}
                    checked={isIncluded}
                    aria-label={`${captureTitle} ${t("feed.privacy.makePublic")}`}
                    aria-describedby={outcomeId}
                    onChange={(event) => {
                      const checked = event.currentTarget.checked;
                      setIncluded((current) => ({
                        ...current,
                        [capture.id]: checked,
                      }));
                    }}
                  />
                  <label
                    id={outcomeId}
                    htmlFor={switchId}
                    className={cn(
                      "cursor-pointer text-xs font-semibold",
                      isIncluded ? "text-foreground" : "text-muted",
                    )}
                  >
                    {isIncluded
                      ? t("feed.privacy.public")
                      : t("feed.privacy.offHint")}
                  </label>
                </div>
              </div>
            );
          })}
        </div>

        <footer className={"flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"}>
          <Button
            variant={"default"}
            size={"sm"}
            data-slot={"post-privacy-back"}
            disabled={loading}
            onClick={onClose}
          >
            {t("feed.privacy.back")}
          </Button>
          <Button
            color={"brand"}
            size={"sm"}
            data-slot={"post-privacy-confirm"}
            loading={loading}
            disabled={!canConfirm}
            onClick={() => onConfirm(includedIds)}
          >
            {confirmLabel}
          </Button>
        </footer>
      </div>
    </Modal>
  );
}
