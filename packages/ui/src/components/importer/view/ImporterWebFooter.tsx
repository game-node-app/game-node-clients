import type {
  ImporterPhase,
  ImporterProgressState,
} from "#@/components/importer/hooks/useImporterController";
import { getImporterStatusOptions } from "#@/components/importer/util/importerFormat";
import { useUserLibrary } from "#@/components/library/hooks/useUserLibrary";
import { Link } from "#@/util";
import { Button, Popover, Select } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import {
  IconAlertTriangle,
  IconChevronDown,
  IconCircleCheckFilled,
  IconDownload,
  IconLoader2,
} from "@tabler/icons-react";
import { ImporterBatchImportRequestDto } from "@repo/wrapper/server";
import { ImporterCheckbox } from "./ImporterCheckbox";

export interface ImporterWebFooterProps {
  phase: ImporterPhase;
  selectedCount: number;
  availableCount: number;
  isIgnoring: boolean;
  progress: ImporterProgressState | null;
  initialStatus: ImporterBatchImportRequestDto.status;
  onInitialStatusChange: (status: ImporterBatchImportRequestDto.status) => void;
  selectedCollectionIds: string[];
  onSelectedCollectionIdsChange: (collectionIds: string[]) => void;
  userId: string | undefined;
  onImportAll: () => void;
  onImportSelected: () => void;
  onIgnore: () => void;
  onStop: () => void;
  onContinue: () => void;
  onRetryFailed: () => void;
  statusLabel: string;
}

const labelClassName = "text-[12px] font-medium text-subtle";

/**
 * Sticky action bar shared by the browse, progress and result phases (Figma
 * W1, W2, W5 and W6). It keeps the import configuration visible while the
 * user browses and switches to progress/result summaries mid-flow.
 */
const ImporterWebFooter = ({
  phase,
  selectedCount,
  availableCount,
  isIgnoring,
  progress,
  initialStatus,
  onInitialStatusChange,
  selectedCollectionIds,
  onSelectedCollectionIdsChange,
  userId,
  onImportAll,
  onImportSelected,
  onIgnore,
  onStop,
  onContinue,
  onRetryFailed,
  statusLabel,
}: ImporterWebFooterProps) => {
  const { t } = useTranslation();
  const userLibraryQuery = useUserLibrary(userId);
  const collections = userLibraryQuery.data?.collections ?? [];
  const statusOptions = getImporterStatusOptions(t);

  function toggleCollection(collectionId: string) {
    if (selectedCollectionIds.includes(collectionId)) {
      onSelectedCollectionIdsChange(
        selectedCollectionIds.filter((id) => id !== collectionId),
      );
      return;
    }

    onSelectedCollectionIdsChange([...selectedCollectionIds, collectionId]);
  }

  const collectionsLabel =
    selectedCollectionIds.length > 0
      ? t("importer.redesign.footer.collectionsSelected", {
          count: selectedCollectionIds.length,
        })
      : t("importer.redesign.footer.collectionsNone");

  const progressPercent =
    progress != null && progress.total > 0
      ? Math.min(100, Math.round((progress.completed / progress.total) * 100))
      : 0;

  const failedCount = progress?.failedGameIds.length ?? 0;
  const importedCount = progress?.imported ?? 0;
  const resultRemaining = progress
    ? Math.max(0, progress.total - progress.completed)
    : 0;

  let resultSubtitle: string;
  if (failedCount === 1) {
    resultSubtitle = t("importer.redesign.result.singleFailedHint", {
      name: progress?.failedGameNames[0] ?? "",
    });
  } else if (failedCount > 1) {
    resultSubtitle = t("importer.redesign.result.multiFailedHint", {
      count: failedCount,
    });
  } else if (progress?.stopped) {
    resultSubtitle = t("importer.redesign.result.stoppedHint", {
      remaining: resultRemaining,
    });
  } else {
    resultSubtitle = t("importer.redesign.result.importedAsStatusWeb", {
      status: statusLabel,
    });
  }

  return (
    <div className={"sticky bottom-0 z-10 w-full bg-body pb-3 pt-2"}>
      <div
        className={
          "flex w-full flex-wrap items-center gap-4 rounded-[8px] border border-solid border-line bg-paper-7 px-4 py-3"
        }
        data-slot="importer-web-footer"
      >
        {phase === "browsing" && (
          <>
            <div className={"flex flex-wrap items-center gap-2"}>
              <span className={labelClassName}>
                {t("importer.redesign.footer.initialStatus")}
              </span>
              <Select
                w={140}
                size={"sm"}
                radius={"md"}
                data={statusOptions}
                value={initialStatus}
                allowDeselect={false}
                rightSection={
                  <IconChevronDown size={14} className={"text-subtle"} />
                }
                aria-label={t("importer.redesign.footer.initialStatus")}
                onChange={(value) => {
                  if (value != null) {
                    onInitialStatusChange(
                      value as ImporterBatchImportRequestDto.status,
                    );
                  }
                }}
              />
            </div>

          <div className={"flex flex-wrap items-center gap-2"}>
            <span className={labelClassName}>
              {t("importer.redesign.footer.collections")}
            </span>
            <Popover position={"top-start"} radius={"md"} shadow={"md"}>
              <Popover.Target>
                <button
                  type={"button"}
                  aria-label={t("importer.redesign.footer.collections")}
                  className={
                    "flex h-[36px] w-[160px] items-center justify-between gap-2 rounded-md border border-solid border-line bg-paper-7 px-3 text-left text-[13px] text-foreground transition-colors hover:bg-panel-raised/50"
                  }
                >
                  <span className={"truncate"}>{collectionsLabel}</span>
                  <IconChevronDown
                    size={14}
                    className={"shrink-0 text-subtle"}
                  />
                </button>
              </Popover.Target>
              <Popover.Dropdown
                className={
                  "w-[220px] border border-solid border-line bg-paper-7 p-1"
                }
              >
                {collections.length === 0 ? (
                  <span className={"block px-2 py-1 text-[12px] text-subtle"}>
                    {t("importer.redesign.footer.collectionsNone")}
                  </span>
                ) : (
                  collections.map((collection) => {
                    const isChecked = selectedCollectionIds.includes(
                      collection.id,
                    );

                    return (
                      <div
                        key={collection.id}
                        className={
                          "flex items-center gap-2 rounded px-1 py-1 hover:bg-panel-raised"
                        }
                      >
                        <ImporterCheckbox
                          state={isChecked ? "checked" : "unchecked"}
                          aria-label={collection.name}
                          onClick={() => toggleCollection(collection.id)}
                        />
                        <button
                          type={"button"}
                          className={
                            "min-w-0 flex-1 truncate text-left text-[13px] text-chalk"
                          }
                          onClick={() => toggleCollection(collection.id)}
                        >
                          {collection.name}
                        </button>
                      </div>
                    );
                  })
                )}
              </Popover.Dropdown>
            </Popover>
          </div>

          <div className={"flex-1"} />

          {selectedCount === 0 ? (
            <Button
              variant={"default"}
              size={"sm"}
              radius={"xs"}
              leftSection={<IconDownload size={16} />}
              disabled={availableCount === 0}
              onClick={onImportAll}
            >
              {t("importer.redesign.footer.importAllCount", {
                count: availableCount,
              })}
            </Button>
          ) : (
            <div className={"flex flex-wrap items-center gap-3"}>
              <Button
                variant={"subtle"}
                color={"dark.0"}
                size={"sm"}
                radius={"xs"}
                loading={isIgnoring}
                onClick={onIgnore}
              >
                {t("importer.redesign.footer.ignore")}
              </Button>
              <Button
                size={"sm"}
                radius={"xs"}
                disabled={isIgnoring}
                onClick={onImportSelected}
              >
                {t("importer.redesign.footer.importCount", {
                  count: selectedCount,
                })}
              </Button>
            </div>
          )}
        </>
      )}

      {phase === "importing" && progress != null && (
        <>
          <div className={"flex items-center gap-3"}>
            <IconLoader2
              size={20}
              className={"shrink-0 animate-spin text-brand"}
            />
            <div className={"flex flex-col gap-[6px]"}>
              <div className={"flex flex-wrap items-baseline gap-2"}>
                <span className={"text-[14px] font-medium text-foreground"}>
                  {t("importer.redesign.progress.importingCount", {
                    count: progress.total,
                  })}
                </span>
                <span className={"text-[12px] text-subtle"}>
                  {t("importer.redesign.progress.completedOfWeb", {
                    done: progress.completed,
                    total: progress.total,
                  })}
                </span>
              </div>
              <div
                className={
                  "h-[4px] w-[280px] max-w-full overflow-hidden rounded-[2px] bg-panel-raised"
                }
                role={"progressbar"}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progressPercent}
              >
                <div
                  className={"h-full rounded-[2px] bg-brand transition-all"}
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          </div>

          <div className={"flex-1"} />

          <Button
            variant={"subtle"}
            color={"dark.0"}
            size={"sm"}
            radius={"xs"}
            disabled={progress.stopping}
            onClick={onStop}
          >
            {progress.stopping
              ? t("importer.redesign.progress.stoppingAfterBatch")
              : t("importer.redesign.progress.stopAfterBatch")}
          </Button>
        </>
      )}

      {phase === "result" && (
        <>
          <div className={"flex items-center gap-3"}>
            {importedCount === 0 && failedCount > 0 ? (
              <IconAlertTriangle
                size={20}
                className={"shrink-0 text-status-warning-text"}
              />
            ) : (
              <IconCircleCheckFilled
                size={20}
                className={"shrink-0 text-status-success-text"}
              />
            )}
            <div className={"flex flex-col gap-[2px]"}>
              <span className={"text-[14px] font-medium text-foreground"}>
                {t("importer.redesign.result.importedCount", {
                  count: importedCount,
                })}
              </span>
              <span className={"text-[12px] text-subtle"}>
                {resultSubtitle}
              </span>
            </div>
          </div>

          <div className={"flex-1"} />

          <div className={"flex flex-wrap items-center gap-3"}>
            {failedCount > 0 ? (
              <Button
                variant={"subtle"}
                color={"dark.0"}
                size={"sm"}
                radius={"xs"}
                onClick={onRetryFailed}
              >
                {t("importer.redesign.result.retryFailed")}
              </Button>
            ) : (
              <Button
                variant={"subtle"}
                color={"dark.0"}
                size={"sm"}
                radius={"xs"}
                onClick={onContinue}
              >
                {t("importer.redesign.result.continueImporting")}
              </Button>
            )}
            <Link href={`/library/${userId}`}>
              <Button size={"sm"} radius={"xs"}>
                {t("importer.redesign.result.viewLibrary")}
              </Button>
            </Link>
          </div>
        </>
      )}
      </div>
    </div>
  );
};

export { ImporterWebFooter };
