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
  "id" | "imageUrl" | "storageKey" | "crop" | "reviewUsages" | "postUsages"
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
type UsageKind = "review" | "post" | "mixed";

function deriveUsageKind(
  captures: CaptureUsageWarningThumbnail[],
): UsageKind {
  let hasReview = false;
  let hasPost = false;
  for (const capture of captures) {
    if ((capture.reviewUsages?.length ?? 0) > 0) hasReview = true;
    if ((capture.postUsages?.length ?? 0) > 0) hasPost = true;
  }
  if (hasReview && hasPost) return "mixed";
  if (hasPost) return "post";
  return "review";
}

function deriveGameName(
  captures: CaptureUsageWarningThumbnail[],
  usage: UsageKind,
  explicitGameName?: string,
): string | undefined {
  if (explicitGameName) return explicitGameName;
  for (const capture of captures) {
    const name =
      usage === "post"
        ? capture.postUsages?.[0]?.gameName
        : capture.reviewUsages?.[0]?.gameName ??
          capture.postUsages?.[0]?.gameName;
    if (name) return name;
  }
  return undefined;
}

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
  const usage = deriveUsageKind(captures);
  const resolvedGameName =
    deriveGameName(captures, usage, gameName) ??
    t("captures.common.unknownGame");

  let title: string;
  let body: string;
  let confirmLabel: string;

  if (action === "delete") {
    confirmLabel = t("captures.warnings.deleteConfirm");
    if (usage === "post") {
      title = bulk
        ? t("captures.warnings.deletePostBulkTitle")
        : t("captures.warnings.deletePostSingleTitle");
      body = bulk
        ? t("captures.warnings.deletePostBulkBody")
        : t("captures.warnings.deletePostSingleBody", {
            game: resolvedGameName,
          });
    } else if (usage === "mixed") {
      title = t("captures.warnings.deleteMixedTitle");
      body = t("captures.warnings.deleteMixedBody");
    } else {
      title = bulk
        ? t("captures.warnings.deleteBulkTitle")
        : t("captures.warnings.deleteSingleTitle");
      const bodyKey = bulk
        ? "captures.warnings.deleteBulkBody"
        : "captures.warnings.deleteSingleBody";
      body = bulk ? t(bodyKey) : t(bodyKey, { game: resolvedGameName });
    }
  } else if (action === "private") {
    confirmLabel = bulk
      ? t("captures.warnings.privateBulkConfirm")
      : t("captures.warnings.privateConfirm");
    title = bulk
      ? t("captures.warnings.privateBulkTitle")
      : t("captures.warnings.privateSingleTitle");
    if (usage === "post") {
      body = bulk
        ? t("captures.warnings.privatePostBulkBody")
        : t("captures.warnings.privatePostSingleBody", {
            game: resolvedGameName,
          });
    } else if (usage === "mixed") {
      body = t("captures.warnings.restrictMixedBody");
    } else {
      const bodyKey = bulk
        ? "captures.warnings.privateBulkBody"
        : "captures.warnings.privateSingleBody";
      body = bulk ? t(bodyKey) : t(bodyKey, { game: resolvedGameName });
    }
  } else {
    confirmLabel = bulk
      ? t("captures.warnings.followersBulkConfirm")
      : t("captures.warnings.followersConfirm");
    title = bulk
      ? t("captures.warnings.followersBulkTitle")
      : t("captures.warnings.followersSingleTitle");
    if (usage === "post") {
      body = bulk
        ? t("captures.warnings.followersPostBulkBody")
        : t("captures.warnings.followersPostSingleBody", {
            game: resolvedGameName,
          });
    } else if (usage === "mixed") {
      body = t("captures.warnings.restrictMixedBody");
    } else {
      const bodyKey = bulk
        ? "captures.warnings.followersBulkBody"
        : "captures.warnings.followersSingleBody";
      body = bulk ? t(bodyKey) : t(bodyKey, { game: resolvedGameName });
    }
  }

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
