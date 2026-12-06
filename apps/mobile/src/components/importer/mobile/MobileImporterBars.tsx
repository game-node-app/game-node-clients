import { Button } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { getImporterStatusOptions, type ImporterProgressState } from "@repo/ui";
import { IconCircleCheckFilled, IconLoader2 } from "@tabler/icons-react";

const BAR_SURFACE =
  "border-t border-solid border-line bg-paper-7 px-4 pt-3 pb-[calc(20px+env(safe-area-inset-bottom,0px))]";

interface ActionBarProps {
  selectedCount: number;
  isIgnoring: boolean;
  onIgnore: () => void;
  onImportSelected: () => void;
}

/** M2: the selection action bar that replaces the app tab bar. */
export function MobileImporterActionBar({
  selectedCount,
  isIgnoring,
  onIgnore,
  onImportSelected,
}: ActionBarProps) {
  const { t } = useTranslation();

  return (
    <div className={`${BAR_SURFACE} flex items-center gap-2`}>
      <Button
        variant="default"
        h={44}
        radius="xs"
        loading={isIgnoring}
        onClick={onIgnore}
      >
        {t("importer.redesign.footer.ignore")}
      </Button>
      <div className="flex-1">
        <Button
          fullWidth
          h={44}
          radius="xs"
          disabled={isIgnoring}
          onClick={onImportSelected}
        >
          {t("importer.redesign.footer.importCount", { count: selectedCount })}
        </Button>
      </div>
    </div>
  );
}

interface ProgressBarProps {
  progress: ImporterProgressState;
  onStop: () => void;
}

/** M4: batched import in flight, with the completed/total counter. */
export function MobileImporterProgressBar({
  progress,
  onStop,
}: ProgressBarProps) {
  const { t } = useTranslation();
  const percent =
    progress.total > 0
      ? Math.min(100, Math.round((progress.completed / progress.total) * 100))
      : 0;

  return (
    <div className={`${BAR_SURFACE} flex flex-col gap-[10px]`}>
      <div className="flex items-center gap-[10px]">
        <IconLoader2
          size={18}
          className="shrink-0 animate-spin text-brand"
          aria-hidden
        />
        <span className="min-w-0 flex-1 truncate text-[14px] font-medium text-chalk">
          {t("importer.redesign.progress.importingCount", {
            count: progress.total,
          })}
        </span>
        <span className="whitespace-nowrap text-[13px] text-subtle">
          {t("importer.redesign.progress.completedOfMobile", {
            done: progress.completed,
            total: progress.total,
          })}
        </span>
        <button
          type="button"
          onClick={onStop}
          disabled={progress.stopping}
          className="pl-2 text-[14px] font-medium text-brand disabled:opacity-50"
        >
          {progress.stopping
            ? t("importer.redesign.progress.stoppingShort")
            : t("importer.redesign.progress.stopShort")}
        </button>
      </div>
      <div className="h-[4px] w-full overflow-hidden rounded-[2px] bg-panel-raised">
        <div
          className="h-full rounded-[2px] bg-brand transition-all"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

interface ResultBarProps {
  progress: ImporterProgressState;
  onRetryFailed: () => void;
  onContinue: () => void;
  onViewLibrary: () => void;
}

/** M5: the finished import summary with retry/view-library actions. */
export function MobileImporterResultBar({
  progress,
  onRetryFailed,
  onContinue,
  onViewLibrary,
}: ResultBarProps) {
  const { t } = useTranslation();

  const failedCount = progress.failedGameIds.length;
  const remaining = Math.max(0, progress.total - progress.completed);
  const statusLabel =
    getImporterStatusOptions(t).find(
      (option) => option.value === progress.statusUsed,
    )?.label ?? "";

  const subtitle =
    failedCount === 1
      ? t("importer.redesign.result.singleFailedHint", {
          name: progress.failedGameNames[0] ?? "",
        })
      : failedCount > 1
        ? t("importer.redesign.result.multiFailedHint", { count: failedCount })
        : progress.stopped
          ? t("importer.redesign.result.stoppedHint", { remaining })
          : t("importer.redesign.result.libraryUpdatedHint");

  return (
    <div className={`${BAR_SURFACE} flex flex-col gap-3`}>
      <div className="flex items-start gap-[10px]">
        <IconCircleCheckFilled
          size={20}
          className="shrink-0 text-status-success-text"
        />
        <div className="flex min-w-0 flex-1 flex-col gap-[2px]">
          <span className="text-[14px] font-medium leading-[19px] text-chalk">
            {t("importer.redesign.result.importedCountAsStatusMobile", {
              count: progress.imported,
              status: statusLabel,
            })}
          </span>
          <span className="text-[12px] leading-[16px] text-subtle">
            {subtitle}
          </span>
        </div>
      </div>
      <div className="flex w-full items-center gap-2">
        {failedCount > 0 ? (
          <Button variant="default" h={44} radius="xs" onClick={onRetryFailed}>
            {t("importer.redesign.result.retryFailed")}
          </Button>
        ) : (
          <Button variant="default" h={44} radius="xs" onClick={onContinue}>
            {t("importer.redesign.result.continueShort")}
          </Button>
        )}
        <div className="flex-1">
          <Button fullWidth h={44} radius="xs" onClick={onViewLibrary}>
            {t("importer.redesign.result.viewLibrary")}
          </Button>
        </div>
      </div>
    </div>
  );
}
