import { type CSSProperties, type ReactNode } from "react";
import { DatePickerInput, DatesProvider } from "@mantine/dates";
import { Switch } from "@mantine/core";
import { IconCalendar } from "@tabler/icons-react";
import dayjs from "dayjs";
import "dayjs/locale/pt-br";
import { useTranslation } from "@repo/locales";
import type { LibraryVisibilityLevel } from "#@/components/collection/collection-entry/visibility/LibraryVisibilityLevel";
import { cn } from "#@/util";
import { EntryAddChip, EntryChip } from "./EntryChip";

/**
 * Minimal structural shape of an entry that the record fields edit. Both
 * `CollectionEntry` (W7′) and `CollectionEntryListItemDto` (W9′ panel) satisfy
 * it, so the same body renders in the entry page and in the quick-edit panel.
 */
export interface EntryRecordEntry {
  id: string;
  startedAt: string | null;
  finishedAt: string | null;
  ownedPlatforms: ReadonlyArray<{
    id: number;
    name: string;
    abbreviation?: string | null;
  }>;
  collections: ReadonlyArray<{ id: string; name: string }>;
  visibility: LibraryVisibilityLevel;
}

export interface EntryRecordFieldsProps {
  entry: EntryRecordEntry;
  /** Emits the new ISO date (or `null` when cleared). */
  onDateChange: (
    field: "startedAt" | "finishedAt",
    value: string | null,
  ) => void;
  onRemovePlatform: (platformId: number) => void;
  onOpenPlatforms: () => void;
  onRemoveCollection: (collectionId: string) => void;
  onOpenCollections: () => void;
  /** `true` when the entry is visible on the profile (not private). */
  onVisibilityChange: (visible: boolean) => void;
  /** Helper shown when the entry is visible ("Anyone can see..."). */
  visibleHelper: string;
  /** Helper shown when the entry is private ("Only you can see..."). */
  hiddenHelper: string;
  /** Rendered between "Coleções" and "Privacidade" (W9′ inserts the review). */
  middleSlot?: ReactNode;
  className?: string;
}

/**
 * dayjs locale of the date inputs. The calendar and the formatted value follow
 * the active UI language instead of an ISO string.
 */
function getDayjsDateLocale(language: string) {
  return language.toLowerCase().startsWith("pt") ? "pt-br" : "en";
}

/** Input chrome only: the framed box around it is the visible field. */
const ENTRY_DATE_INPUT_STYLES = {
  input: {
    border: 0,
    backgroundColor: "transparent",
    height: "1.25rem",
    minHeight: "1.25rem",
    paddingBlock: 0,
    paddingInlineStart: "1.25rem",
    paddingInlineEnd: "1.5rem",
  },
} satisfies Partial<Record<string, CSSProperties>>;

interface EntryDateFieldProps {
  label: string;
  value: string | null;
  onChange: (value: string | null) => void;
  locale: string;
  format: string;
  placeholder: string;
}

function EntryDateField({
  label,
  value,
  onChange,
  locale,
  format,
  placeholder,
}: EntryDateFieldProps) {
  return (
    <div
      className="flex min-w-0 flex-1 flex-col gap-1 rounded-[8px] border border-nav-border bg-nav-raised px-[10px] py-[8px]"
      data-slot="entry-record-date"
    >
      <span className="text-[12px] text-dimmed-1">{label}</span>
      <DatePickerInput
        className="min-w-0"
        value={value ? dayjs(value).format("YYYY-MM-DD") : null}
        onChange={(next) => onChange(next ? dayjs(next).toISOString() : null)}
        valueFormat="YYYY-MM-DD"
        valueFormatter={({ date }) =>
          typeof date === "string"
            ? dayjs(date).locale(locale).format(format)
            : ""
        }
        placeholder={placeholder}
        aria-label={label}
        leftSection={<IconCalendar size={14} aria-hidden />}
        leftSectionWidth={20}
        clearable
        size="xs"
        // The panel is an Ionic bottom sheet on mobile; keep the calendar above it.
        popoverProps={{ zIndex: 30000 }}
        styles={ENTRY_DATE_INPUT_STYLES}
        classNames={{
          input: "text-[14px] font-medium text-nav-text",
          placeholder: "text-[12px] text-nav-muted",
        }}
      />
    </div>
  );
}

function EntryRecordField({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex w-full flex-col gap-2" data-slot="entry-record-field">
      <p className="text-[12px] font-medium text-dimmed-1">{label}</p>
      {children}
    </div>
  );
}

/**
 * Body of the shared "Seu registro" card (Figma W7′ and W9′): dates,
 * platforms, collections, an optional middle slot (the panel's review) and the
 * profile visibility switch. Mutation logic lives in the host; this component
 * only renders and reports the edits.
 */
export function EntryRecordFields({
  entry,
  onDateChange,
  onRemovePlatform,
  onOpenPlatforms,
  onRemoveCollection,
  onOpenCollections,
  onVisibilityChange,
  visibleHelper,
  hiddenHelper,
  middleSlot,
  className,
}: EntryRecordFieldsProps) {
  const { t, i18n } = useTranslation();
  const dateLocale = getDayjsDateLocale(
    i18n.resolvedLanguage || i18n.language || "en",
  );
  const dateFormat = dateLocale === "pt-br" ? "DD MMM YYYY" : "MMM DD, YYYY";
  const isVisible = entry.visibility !== "private";

  return (
    <div
      className={cn("flex w-full flex-col gap-5", className)}
      data-slot="entry-record-fields"
    >
      <EntryRecordField label={t("library.entryPage.record.dates")}>
        <DatesProvider settings={{ locale: dateLocale }}>
          <div className="grid w-full grid-cols-2 gap-2">
            <EntryDateField
              label={t("library.entryPage.record.started")}
              value={entry.startedAt}
              onChange={(value) => onDateChange("startedAt", value)}
              locale={dateLocale}
              format={dateFormat}
              placeholder={t("library.panel.pickDate")}
            />
            <EntryDateField
              label={t("library.entryPage.record.finished")}
              value={entry.finishedAt}
              onChange={(value) => onDateChange("finishedAt", value)}
              locale={dateLocale}
              format={dateFormat}
              placeholder={t("library.panel.pickDate")}
            />
          </div>
        </DatesProvider>
      </EntryRecordField>

      <EntryRecordField label={t("library.entryPage.record.platforms")}>
        <div className="flex w-full flex-wrap items-center gap-[6px]">
          {entry.ownedPlatforms.map((platform) => {
            const label = platform.abbreviation || platform.name;

            return (
              <EntryChip
                key={platform.id}
                label={label}
                removeLabel={t("library.entryPage.record.removePlatform", {
                  platform: label,
                })}
                onRemove={() => onRemovePlatform(platform.id)}
              />
            );
          })}
          <EntryAddChip onClick={onOpenPlatforms} />
        </div>
      </EntryRecordField>

      <EntryRecordField label={t("library.entryPage.record.collections")}>
        <div className="flex w-full flex-wrap items-center gap-[6px]">
          {entry.collections.map((collection) => (
            <EntryChip
              key={collection.id}
              label={collection.name}
              removeLabel={t("library.entryPage.record.removeCollection", {
                collection: collection.name,
              })}
              onRemove={() => onRemoveCollection(collection.id)}
            />
          ))}
          <EntryAddChip onClick={onOpenCollections} />
        </div>
      </EntryRecordField>

      {middleSlot}

      <EntryRecordField label={t("library.entryPage.record.privacy")}>
        <div className="flex w-full items-center gap-3">
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <p className="text-[14px] font-medium text-nav-text">
              {t("library.entryPage.record.visibleOnProfile")}
            </p>
            <p className="text-[12px] text-dimmed-1">
              {isVisible ? visibleHelper : hiddenHelper}
            </p>
          </div>
          <Switch
            size="sm"
            color="brand"
            checked={isVisible}
            onChange={(event) =>
              onVisibilityChange(event.currentTarget.checked)
            }
            aria-label={t("library.entryPage.record.visibleOnProfile")}
          />
        </div>
      </EntryRecordField>
    </div>
  );
}
