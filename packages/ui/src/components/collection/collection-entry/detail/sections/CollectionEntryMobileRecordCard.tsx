import { useState, type ReactNode } from "react";
import { Switch } from "@mantine/core";
import { DatePicker, DatesProvider } from "@mantine/dates";
import { useTranslation } from "@repo/locales";
import type { CollectionEntry, Game } from "@repo/wrapper/server";
import {
  IconCalendar,
  IconChevronRight,
  IconCircleCheck,
  IconDeviceGamepad2,
  IconEye,
  IconFolder,
} from "@tabler/icons-react";
import dayjs from "dayjs";
import { formatLibraryDate } from "#@/components/library/util/formatLibraryEntry";
import { Modal } from "#@/util";
import { cn } from "#@/util";
import { getEntryDayjsLocale } from "./format";

export type MobileRecordSaveState = "saved" | "saving" | "error";

export interface CollectionEntryMobileRecordCardProps {
  entry: CollectionEntry;
  game?: Game;
  saveState: MobileRecordSaveState;
  onDateChange: (started: boolean, iso: string | null) => void;
  onOpenPlatforms: () => void;
  onOpenCollections: () => void;
  onToggleVisibility: (visible: boolean) => void;
}

type DateField = "started" | "finished";

function RecordRow({
  first,
  children,
}: {
  first?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex w-full items-center gap-3 pl-3.5 pr-3 py-[13px]",
        !first && "border-t border-nav-border",
      )}
    >
      {children}
    </div>
  );
}

function RowValue({ children }: { children: ReactNode }) {
  return (
    <p className="max-w-[60%] shrink-0 truncate text-right text-[14px] font-medium text-nav-text">
      {children}
    </p>
  );
}

/**
 * M8′ "Seu registro": the owner's native grouped list with the library dates,
 * owned platforms, collection count and profile visibility. The parent owns
 * the save mutation; this card only reports the changes.
 */
export function CollectionEntryMobileRecordCard({
  entry,
  game,
  saveState,
  onDateChange,
  onOpenPlatforms,
  onOpenCollections,
  onToggleVisibility,
}: CollectionEntryMobileRecordCardProps) {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage || i18n.language || "en";
  const dayjsLocale = getEntryDayjsLocale(language);
  const [dateField, setDateField] = useState<DateField | null>(null);

  const startedAt = formatLibraryDate(entry.startedAt, language) ?? "—";
  const finishedAt = formatLibraryDate(entry.finishedAt, language) ?? "—";
  const platforms =
    entry.ownedPlatforms
      .map((platform) => platform.abbreviation || platform.name)
      .filter(Boolean)
      .join(", ") || t("library.entryPage.record.none");

  const currentDate =
    dateField === "started"
      ? entry.startedAt
      : dateField === "finished"
        ? entry.finishedAt
        : null;
  const datePickerValue = currentDate
    ? dayjs(currentDate).format("YYYY-MM-DD")
    : null;

  const closeDatePicker = () => setDateField(null);
  const applyDate = (value: string | null) => {
    if (!dateField) return;
    onDateChange(
      dateField === "started",
      value ? dayjs(value).toISOString() : null,
    );
    closeDatePicker();
  };

  const saveLabel =
    saveState === "saving"
      ? t("library.entryPage.record.saving")
      : saveState === "error"
        ? t("library.entryPage.record.saveError")
        : t("library.entryPage.record.saved");

  return (
    <section
      className="flex w-full flex-col gap-2"
      aria-label={
        game
          ? `${t("library.entryPage.record.title")} · ${game.name}`
          : t("library.entryPage.record.title")
      }
    >
      <div className="flex w-full items-center gap-2">
        <p className="truncate text-[15px] font-semibold text-nav-text">
          {t("library.entryPage.record.title")}
        </p>
        <span className="flex-1" />
        <p
          className={cn(
            "shrink-0 text-[12px]",
            saveState === "error" ? "text-status-danger-text" : "text-dimmed-1",
          )}
          aria-live="polite"
        >
          {saveLabel}
        </p>
      </div>

      <div className="flex w-full flex-col overflow-hidden rounded-[12px] border border-nav-border bg-nav-surface">
        <RecordRow first>
          <button
            type="button"
            onClick={() => setDateField("started")}
            className="pointer-events-auto flex w-full items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
          >
            <IconCalendar
              size={18}
              className="shrink-0 text-nav-muted"
              aria-hidden
            />
            <p className="text-[14px] text-nav-muted">
              {t("library.entryPage.record.started")}
            </p>
            <span className="flex-1" />
            <RowValue>{startedAt}</RowValue>
            <IconChevronRight
              size={16}
              className="shrink-0 text-dimmed-1"
              aria-hidden
            />
          </button>
        </RecordRow>

        <RecordRow>
          <button
            type="button"
            onClick={() => setDateField("finished")}
            className="pointer-events-auto flex w-full items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
          >
            <IconCircleCheck
              size={18}
              className="shrink-0 text-nav-muted"
              aria-hidden
            />
            <p className="text-[14px] text-nav-muted">
              {t("library.entryPage.record.finished")}
            </p>
            <span className="flex-1" />
            <RowValue>{finishedAt}</RowValue>
            <IconChevronRight
              size={16}
              className="shrink-0 text-dimmed-1"
              aria-hidden
            />
          </button>
        </RecordRow>

        <RecordRow>
          <button
            type="button"
            onClick={onOpenPlatforms}
            className="pointer-events-auto flex w-full items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
          >
            <IconDeviceGamepad2
              size={18}
              className="shrink-0 text-nav-muted"
              aria-hidden
            />
            <p className="text-[14px] text-nav-muted">
              {t("library.entryPage.record.platforms")}
            </p>
            <span className="flex-1" />
            <RowValue>{platforms}</RowValue>
            <IconChevronRight
              size={16}
              className="shrink-0 text-dimmed-1"
              aria-hidden
            />
          </button>
        </RecordRow>

        <RecordRow>
          <button
            type="button"
            onClick={onOpenCollections}
            className="pointer-events-auto flex w-full items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
          >
            <IconFolder
              size={18}
              className="shrink-0 text-nav-muted"
              aria-hidden
            />
            <p className="text-[14px] text-nav-muted">
              {t("library.entryPage.record.collections")}
            </p>
            <span className="flex-1" />
            <RowValue>{entry.collections.length}</RowValue>
            <IconChevronRight
              size={16}
              className="shrink-0 text-dimmed-1"
              aria-hidden
            />
          </button>
        </RecordRow>

        <RecordRow>
          <IconEye size={18} className="shrink-0 text-nav-muted" aria-hidden />
          <p className="text-[14px] text-nav-muted">
            {t("library.entryPage.record.visibleOnProfile")}
          </p>
          <span className="flex-1" />
          <Switch
            checked={entry.visibility !== "private"}
            onChange={(event) =>
              onToggleVisibility(event.currentTarget.checked)
            }
            color="brand"
            size="sm"
            aria-label={t("library.entryPage.record.visibleOnProfile")}
          />
        </RecordRow>
      </div>

      <Modal
        title={
          dateField === "started"
            ? t("library.entryPage.record.started")
            : t("library.entryPage.record.finished")
        }
        opened={dateField != null}
        onClose={closeDatePicker}
        size="md"
      >
        <DatesProvider settings={{ locale: dayjsLocale }}>
          <DatePicker
            value={datePickerValue}
            onChange={applyDate}
            fullWidth
            className="w-full"
          />
        </DatesProvider>
        <button
          type="button"
          onClick={() => applyDate(null)}
          className="mt-4 inline-flex h-10 w-full items-center justify-center rounded-[8px] border border-nav-border bg-nav-raised px-3 text-[14px] font-medium text-nav-text transition-colors hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
        >
          {t("actions.clear")}
        </button>
      </Modal>
    </section>
  );
}
