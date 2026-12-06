import { Button } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { cn, getImporterStatusOptions, useUserLibrary } from "@repo/ui";
import { ImporterBatchImportRequestDto } from "@repo/wrapper/server";
import {
  IconCheck,
  IconChevronLeft,
  IconChevronRight,
  IconFolder,
  IconInfoCircle,
} from "@tabler/icons-react";
import { useState } from "react";

const STATUS_DOT_CLASS: Record<ImporterBatchImportRequestDto.status, string> = {
  [ImporterBatchImportRequestDto.status.PLANNED]: "bg-dimmed-1",
  [ImporterBatchImportRequestDto.status.PLAYING]: "bg-brand",
  [ImporterBatchImportRequestDto.status.FINISHED]: "bg-status-success-text",
  [ImporterBatchImportRequestDto.status.ONGOING]: "bg-status-warning-text",
  [ImporterBatchImportRequestDto.status.DROPPED]: "bg-status-danger-strong",
};

interface Props {
  targetCount: number;
  initialStatus: ImporterBatchImportRequestDto.status;
  selectedCollectionIds: string[];
  userId: string | undefined;
  onClose: () => void;
  onConfirm: (
    status: ImporterBatchImportRequestDto.status,
    collectionIds: string[],
  ) => void;
}

/**
 * M3 options sheet: status, collections and the confirm CTA. Collections
 * expand inline (instead of a second sheet) so the whole decision stays in
 * one bottom sheet, which is how the mobile frame reads.
 *
 * The parent only mounts this component while the sheet is open, so the local
 * draft (status/collections) always starts from the controller's current
 * values without an effect syncing them back.
 */
export function MobileImporterOptionsSheet({
  targetCount,
  initialStatus,
  selectedCollectionIds,
  userId,
  onClose,
  onConfirm,
}: Props) {
  const { t } = useTranslation();
  const libraryQuery = useUserLibrary(userId);
  const statusOptions = getImporterStatusOptions(t);

  const [status, setStatus] =
    useState<ImporterBatchImportRequestDto.status>(initialStatus);
  const [collectionIds, setCollectionIds] = useState<string[]>(
    selectedCollectionIds,
  );
  const [view, setView] = useState<"options" | "collections">("options");

  const collections = libraryQuery.data?.collections ?? [];
  const collectionsValue =
    collectionIds.length === 0
      ? t("importer.redesign.footer.collectionsNone")
      : t("importer.redesign.footer.collectionsSelected", {
          count: collectionIds.length,
        });

  function toggleCollection(collectionId: string) {
    setCollectionIds((previous) =>
      previous.includes(collectionId)
        ? previous.filter((id) => id !== collectionId)
        : [...previous, collectionId],
    );
  }

  return (
    <div
      className="fixed inset-0 z-[1000] flex flex-col justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={t("importer.redesign.sheet.title", { count: targetCount })}
      data-testid="mobile-importer-options-sheet"
    >
      <button
        type="button"
        aria-label={t("actions.close")}
        onClick={onClose}
        className="absolute inset-0"
        style={{
          backgroundColor:
            "color-mix(in srgb, var(--gn-media-scrim) 65%, transparent)",
        }}
      />
      <div className="relative flex flex-col gap-5 rounded-t-[16px] border-t border-solid border-line bg-paper-7 px-4 pb-[calc(24px+env(safe-area-inset-bottom,0px))] pt-2">
        <div className="flex justify-center">
          <span className="h-[4px] w-[36px] rounded-[2px] bg-panel-raised" />
        </div>

        {view === "collections" ? (
          <div
            className="flex flex-col gap-3"
            data-testid="importer-collections-picker"
          >
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label={t("actions.goBack")}
                onClick={() => setView("options")}
                className="flex size-8 shrink-0 items-center justify-center"
              >
                <IconChevronLeft size={20} className="text-chalk" />
              </button>
              <span className="flex-1 text-[16px] font-semibold text-chalk">
                {t("importer.redesign.sheet.collectionsPickerTitle")}
              </span>
              <button
                type="button"
                onClick={() => setView("options")}
                className="h-8 px-1 text-[14px] font-medium text-brand"
              >
                {t("importer.redesign.sheet.done")}
              </button>
            </div>

            {libraryQuery.isLoading ? (
              <span className="px-1 py-3 text-[13px] text-subtle">
                {t("common.loading")}
              </span>
            ) : collections.length === 0 ? (
              <span className="px-1 py-3 text-[13px] text-subtle">
                {t("importer.redesign.footer.collectionsNone")}
              </span>
            ) : (
              <div className="flex max-h-[240px] flex-col gap-1 overflow-y-auto">
                {collections.map((collection) => {
                  const checked = collectionIds.includes(collection.id);

                  return (
                    <button
                      key={collection.id}
                      type="button"
                      aria-pressed={checked}
                      onClick={() => toggleCollection(collection.id)}
                      className="flex items-center gap-3 rounded-[8px] p-2 text-left"
                    >
                      <span
                        aria-hidden
                        className={cn(
                          "flex size-5 shrink-0 items-center justify-center rounded-[4px]",
                          checked
                            ? "bg-brand text-brand-filled-text"
                            : "border border-solid border-line-strong bg-nav-canvas",
                        )}
                      >
                        {checked ? <IconCheck size={14} stroke={2.5} /> : null}
                      </span>
                      <span className="truncate text-[14px] text-chalk">
                        {collection.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-1">
              <h2 className="text-[18px] font-semibold leading-[24px] text-chalk">
                {t("importer.redesign.sheet.title", { count: targetCount })}
              </h2>
              <p className="text-[13px] leading-[18px] text-subtle">
                {t("importer.redesign.sheet.subtitle")}
              </p>
            </div>

            <div className="flex flex-col gap-[10px]">
              <span className="text-[14px] font-medium leading-[19px] text-chalk">
                {t("importer.redesign.sheet.statusLabel")}
              </span>
              <div className="flex flex-wrap gap-2" role="group">
                {statusOptions.map((option) => {
                  const selected = option.value === status;

                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setStatus(option.value)}
                      className={cn(
                        "flex h-[36px] items-center gap-[6px] rounded-[16px] border border-solid px-3 text-[13px] font-medium",
                        selected
                          ? "border-brand bg-nav-accent-subtle text-brand"
                          : "border-line bg-transparent text-chalk",
                      )}
                    >
                      <span
                        aria-hidden
                        className={cn(
                          "size-[6px] rounded-full",
                          STATUS_DOT_CLASS[option.value],
                        )}
                      />
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setView("collections")}
              className="flex h-[48px] w-full items-center gap-3 rounded-[8px] border border-solid border-line pl-3 pr-2"
              data-testid="importer-collections-row"
            >
              <IconFolder size={18} className="shrink-0 text-subtle" />
              <span className="flex-1 text-left text-[14px] font-medium text-chalk">
                {t("importer.redesign.sheet.addToCollections")}
              </span>
              <span className="text-[13px] text-dimmed-1">
                {collectionsValue}
              </span>
              <IconChevronRight size={18} className="shrink-0 text-dimmed-1" />
            </button>
          </>
        )}

        <div className="flex items-start gap-2">
          <IconInfoCircle
            size={16}
            className="mt-[1px] shrink-0 text-dimmed-1"
          />
          <span className="text-[12px] leading-[16px] text-dimmed-1">
            {t("importer.redesign.sheet.skipDuplicatesHint")}
          </span>
        </div>

        <Button
          fullWidth
          h={48}
          radius="xs"
          onClick={() => onConfirm(status, collectionIds)}
        >
          {t("importer.redesign.sheet.title", { count: targetCount })}
        </Button>
      </div>
    </div>
  );
}
