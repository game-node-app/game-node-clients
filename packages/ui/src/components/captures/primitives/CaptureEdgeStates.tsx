import { Button, Progress } from "@mantine/core";
import {
  IconAlertTriangle,
  IconCheck,
  IconCloudUpload,
  IconCrown,
  IconDeviceFloppy,
  IconPhotoScan,
  IconRefresh,
  IconStack2,
} from "@tabler/icons-react";
import { useI18nContext, useTranslation } from "@repo/locales";
import { cn } from "#@/util";
import { ListEmptyState } from "#@/components/general/ListEmptyState";
import { formatCaptureBytes } from "../util/captureConstants";

export interface CaptureEmptyStateProps {
  isOwner: boolean;
  username?: string | null;
  onUpload?: () => void;
  className?: string;
}

/** Empty gallery/album placeholder (W7). Owners get the upload CTA. */
export function CaptureEmptyState({
  isOwner,
  username,
  onUpload,
  className,
}: CaptureEmptyStateProps) {
  const { t } = useTranslation();

  return (
    <ListEmptyState
      className={className}
      icon={<IconPhotoScan size={28} stroke={1.5} />}
      title={
        isOwner
          ? t("captures.edge.emptyTitle")
          : t("captures.edge.emptyVisitor", { username: username ?? "" })
      }
      description={isOwner ? t("captures.edge.emptyDescription") : undefined}
      action={
        isOwner && onUpload ? (
          <Button
            color={"brand"}
            leftSection={<IconCloudUpload size={16} />}
            onClick={onUpload}
          >
            {t("captures.edge.emptyAction")}
          </Button>
        ) : undefined
      }
    />
  );
}

export interface CapturePartialFailureFile {
  filename: string;
  /** Optional translated reason; defaults to the queue "timed out" line. */
  reason?: string;
}

export interface CapturePartialFailureCardProps {
  publishedFiles: readonly CapturePartialFailureFile[];
  failedFiles: readonly CapturePartialFailureFile[];
  onRetryFailed?: () => void;
  onSaveDraft?: () => void;
  isRetrying?: boolean;
  className?: string;
}

interface CapturePartialFailureRowProps {
  file: CapturePartialFailureFile;
  failed: boolean;
  fallbackStatus: string;
}

function CapturePartialFailureRow({
  file,
  failed,
  fallbackStatus,
}: CapturePartialFailureRowProps) {
  return (
    <li className={"bg-paper-3 flex items-center gap-2 rounded-sm px-2.5 py-2"}>
      {failed ? (
        <IconAlertTriangle
          size={14}
          className={"text-status-danger-text shrink-0"}
          aria-hidden
        />
      ) : (
        <IconCheck
          size={14}
          className={"text-status-success-text shrink-0"}
          aria-hidden
        />
      )}
      <span className={"text-foreground min-w-0 flex-1 truncate text-xs"}>
        {file.filename}
      </span>
      <span
        className={cn(
          "shrink-0 text-xs",
          failed ? "text-status-danger-text" : "text-status-success-text",
        )}
      >
        {failed ? (file.reason ?? fallbackStatus) : fallbackStatus}
      </span>
    </li>
  );
}

/**
 * W7 partial-failure card: the queue keeps captions/moments/spoiler settings
 * after some items time out, and offers a retry for the failed files plus a
 * local draft save.
 */
export function CapturePartialFailureCard({
  publishedFiles,
  failedFiles,
  onRetryFailed,
  onSaveDraft,
  isRetrying = false,
  className,
}: CapturePartialFailureCardProps) {
  const { t } = useTranslation();
  const total = publishedFiles.length + failedFiles.length;

  return (
    <div
      className={cn(
        "border-line bg-paper-2 w-full rounded-md border p-4 sm:p-5",
        className,
      )}
    >
      <div className={"flex items-start gap-3"}>
        <span
          className={
            "bg-status-danger-strong/15 text-status-danger-text grid h-10 w-10 shrink-0 place-items-center rounded-full"
          }
        >
          <IconAlertTriangle size={20} aria-hidden />
        </span>
        <div className={"min-w-0"}>
          <p className={"text-foreground m-0 text-sm font-semibold"}>
            {t("captures.edge.failedTitle", {
              failed: failedFiles.length,
              total,
            })}
          </p>
          <p className={"text-muted m-0 mt-1 text-xs"}>
            {t("captures.edge.failedDescription")}
          </p>
        </div>
      </div>

      <ul
        className={
          "m-0 mt-4 max-h-52 list-none space-y-1.5 overflow-y-auto p-0"
        }
      >
        {failedFiles.map((file, index) => (
          <CapturePartialFailureRow
            key={`failed-${file.filename}-${index}`}
            file={file}
            failed
            fallbackStatus={t("captures.edge.itemTimedOut")}
          />
        ))}
        {publishedFiles.map((file, index) => (
          <CapturePartialFailureRow
            key={`published-${file.filename}-${index}`}
            file={file}
            failed={false}
            fallbackStatus={t("captures.edge.itemPublished")}
          />
        ))}
      </ul>

      <div className={"mt-4 flex flex-wrap items-center gap-2"}>
        {onRetryFailed && (
          <Button
            color={"brand"}
            size={"sm"}
            leftSection={<IconRefresh size={16} />}
            loading={isRetrying}
            disabled={failedFiles.length === 0}
            onClick={onRetryFailed}
          >
            {t("captures.edge.retryFailed", { count: failedFiles.length })}
          </Button>
        )}
        {onSaveDraft && (
          <Button
            variant={"default"}
            size={"sm"}
            leftSection={<IconDeviceFloppy size={16} />}
            onClick={onSaveDraft}
          >
            {t("captures.edge.saveDraft")}
          </Button>
        )}
      </div>
    </div>
  );
}

export interface CaptureQuotaFullCardProps {
  usedBytes: number;
  limitBytes: number;
  totalCaptures: number;
  onManageCaptures: () => void;
  onExploreSupporter?: () => void;
  className?: string;
}

/**
 * W7 quota state: the published gallery stays online; the next upload needs
 * space freed or the Supporter upsell (50 GB + 4K).
 */
export function CaptureQuotaFullCard({
  usedBytes,
  limitBytes,
  totalCaptures,
  onManageCaptures,
  onExploreSupporter,
  className,
}: CaptureQuotaFullCardProps) {
  const { t } = useTranslation();
  const { language } = useI18nContext();
  const usedLabel = formatCaptureBytes(usedBytes, language);
  const limitLabel = formatCaptureBytes(limitBytes, language);
  const percent =
    limitBytes > 0
      ? Math.min(100, Math.max(0, Math.round((usedBytes / limitBytes) * 100)))
      : 0;

  return (
    <div
      className={cn(
        "border-line bg-paper-2 w-full rounded-md border p-4 sm:p-5",
        className,
      )}
    >
      <div className={"flex items-start gap-3"}>
        <span
          className={
            "bg-brand/15 text-brand-4 grid h-10 w-10 shrink-0 place-items-center rounded-full"
          }
        >
          <IconStack2 size={20} aria-hidden />
        </span>
        <div className={"min-w-0"}>
          <p className={"text-foreground m-0 text-sm font-semibold"}>
            {t("captures.edge.quotaFullTitle", { limit: limitLabel })}
          </p>
          <p className={"text-muted m-0 mt-1 text-xs"}>
            {t("captures.edge.quotaFullDescription", {
              count: totalCaptures,
            })}
          </p>
        </div>
      </div>

      <div className={"bg-paper-3 mt-4 rounded-md p-3"}>
        <div
          className={
            "text-muted flex items-center justify-between gap-3 text-xs"
          }
        >
          <span className={"min-w-0 truncate"}>
            {t("captures.edge.quotaFullSummary", {
              used: usedLabel,
              limit: limitLabel,
              count: totalCaptures,
            })}
          </span>
          <span
            className={"text-foreground shrink-0 font-semibold tabular-nums"}
          >
            {percent}%
          </span>
        </div>
        <Progress
          value={percent}
          color={"brand"}
          size={"sm"}
          radius={"xl"}
          className={"mt-2"}
          aria-label={t("captures.edge.quotaFullSummary", {
            used: usedLabel,
            limit: limitLabel,
            count: totalCaptures,
          })}
        />
      </div>

      <div className={"mt-4 flex flex-wrap items-center gap-2"}>
        <Button color={"brand"} size={"sm"} onClick={onManageCaptures}>
          {t("captures.edge.manageCaptures")}
        </Button>
      </div>

      {onExploreSupporter && (
        <div
          className={
            "border-premium/40 bg-premium/10 text-foreground mt-3 rounded-md border p-3"
          }
        >
          <p className={"m-0 flex items-center gap-1.5 text-sm font-semibold"}>
            <IconCrown size={16} aria-hidden />
            {t("captures.edge.supporterUpsellTitle")}
          </p>
          <p className={"m-0 mt-1 text-xs opacity-90"}>
            {t("captures.edge.supporterUpsellDesc")}
          </p>
          <button
            type={"button"}
            onClick={onExploreSupporter}
            className={
              "text-premium-text focus-visible:ring-focus mt-2 inline-flex items-center gap-1 text-xs font-semibold hover:underline focus-visible:outline-none focus-visible:ring-2"
            }
          >
            {t("captures.edge.supporterUpsellCta")}
          </button>
        </div>
      )}
    </div>
  );
}
