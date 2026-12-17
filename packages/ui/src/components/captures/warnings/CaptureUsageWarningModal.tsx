import { useId } from "react";
import { Button } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import type { CaptureResponseDto } from "@repo/wrapper/server";
import { Modal, cn, type BaseModalProps } from "#@/util";
import {
  getCaptureCropStyle,
  getCaptureImageUrl,
} from "../util/captureConstants";
import styles from "./CaptureUsageWarningModal.module.css";

export type CaptureUsageWarningAction = "delete" | "private" | "followers";

export type CaptureUsageWarningThumbnail = Pick<
  CaptureResponseDto,
  "id" | "imageUrl" | "storageKey" | "crop"
>;

export interface CaptureUsageWarningModalProps extends BaseModalProps {
  action: CaptureUsageWarningAction;
  /** Plural copy and compact thumbnails for multi-capture actions. */
  bulk?: boolean;
  /** Game name of the first reviewing game, used by single-capture copy. */
  gameName?: string;
  captures: CaptureUsageWarningThumbnail[];
  onConfirm: () => void;
  loading?: boolean;
}

const MAX_BULK_THUMBNAILS = 3;

/**
 * Shared owner warning for captures referenced by reviews. Deleting or
 * restricting a used capture must be confirmed explicitly; the parent owns
 * the mutation and only performs it from `onConfirm`.
 */
export function CaptureUsageWarningModal({
  opened,
  onClose,
  action,
  bulk = false,
  gameName,
  captures,
  onConfirm,
  loading = false,
}: CaptureUsageWarningModalProps) {
  const { t } = useTranslation();
  const titleId = useId();
  const bodyId = useId();

  const title = t(
    action === "delete"
      ? bulk
        ? "captures.warnings.deleteBulkTitle"
        : "captures.warnings.deleteSingleTitle"
      : action === "private"
        ? bulk
          ? "captures.warnings.privateBulkTitle"
          : "captures.warnings.privateSingleTitle"
        : bulk
          ? "captures.warnings.followersBulkTitle"
          : "captures.warnings.followersSingleTitle",
  );

  const bodyKey =
    action === "delete"
      ? bulk
        ? "captures.warnings.deleteBulkBody"
        : "captures.warnings.deleteSingleBody"
      : action === "private"
        ? bulk
          ? "captures.warnings.privateBulkBody"
          : "captures.warnings.privateSingleBody"
        : bulk
          ? "captures.warnings.followersBulkBody"
          : "captures.warnings.followersSingleBody";

  const body = bulk
    ? t(bodyKey)
    : t(bodyKey, { game: gameName ?? t("captures.common.unknownGame") });

  const confirmLabel = t(
    action === "delete"
      ? "captures.warnings.deleteConfirm"
      : action === "private"
        ? bulk
          ? "captures.warnings.privateBulkConfirm"
          : "captures.warnings.privateConfirm"
        : bulk
          ? "captures.warnings.followersBulkConfirm"
          : "captures.warnings.followersConfirm",
  );

  const thumbnails = bulk
    ? captures.slice(0, MAX_BULK_THUMBNAILS)
    : captures.slice(0, 1);

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      withCloseButton={false}
      padding={0}
      centered
      size={416}
      dialogLabel={title}
      classNames={{ content: styles.modalContent, body: styles.modalBody }}
    >
      <div
        className={styles.card}
        role={"alertdialog"}
        aria-modal={"true"}
        aria-labelledby={titleId}
        aria-describedby={bodyId}
        data-slot={"capture-usage-warning-card"}
        data-action={action}
        data-bulk={bulk ? "true" : "false"}
      >
        {thumbnails.length > 0 && (
          <div className={styles.thumbnailRow}>
            {thumbnails.map((capture) => {
              const imageSource = getCaptureImageUrl(
                capture.imageUrl || capture.storageKey,
              );

              return (
                <span
                  key={capture.id}
                  className={cn(styles.thumbnail, bulk && styles.thumbnailBulk)}
                >
                  {imageSource ? (
                    <img
                      src={imageSource}
                      alt={""}
                      aria-hidden
                      data-slot={"capture-usage-warning-thumbnail"}
                      className={styles.thumbnailImage}
                      style={getCaptureCropStyle(capture.crop)}
                    />
                  ) : (
                    <span className={styles.thumbnailFallback} aria-hidden />
                  )}
                </span>
              );
            })}
          </div>
        )}

        <h2
          id={titleId}
          className={styles.title}
          data-slot={"capture-usage-warning-title"}
        >
          {title}
        </h2>
        <p
          id={bodyId}
          className={styles.body}
          data-slot={"capture-usage-warning-body"}
        >
          {body}
        </p>

        <div className={styles.actions}>
          <Button
            variant={"default"}
            className={styles.actionButton}
            data-slot={"capture-usage-warning-cancel"}
            disabled={loading}
            onClick={onClose}
          >
            {t("captures.common.cancel")}
          </Button>
          <Button
            color={action === "delete" ? "red" : "brand"}
            className={styles.actionButton}
            data-slot={"capture-usage-warning-confirm"}
            loading={loading}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
