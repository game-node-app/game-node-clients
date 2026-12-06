import { IconTrophy } from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import { formatLibraryDate } from "#@/components/library/util/formatLibraryEntry";
import { cn } from "#@/util";

export interface EntryAchievementRowProps {
  /** Achievement name. */
  name: string;
  /** ISO date the achievement was obtained; omitted when still locked. */
  obtainedAt?: string | null;
  /** Achievement icon image; the trophy fallback is used when absent. */
  iconUrl?: string | null;
  className?: string;
}

/**
 * Figma `Entry/Achievement row`: a raised tile with the achievement icon (or a
 * brand trophy) and the name over the obtained date.
 */
export function EntryAchievementRow({
  name,
  obtainedAt,
  iconUrl,
  className,
}: EntryAchievementRowProps) {
  const { i18n } = useTranslation();
  const locale = i18n.resolvedLanguage || i18n.language || "en";
  const date = formatLibraryDate(obtainedAt, locale);

  return (
    <div
      className={cn("flex items-center gap-3", className)}
      data-slot="entry-achievement-row"
    >
      <span className="flex shrink-0 items-start overflow-clip rounded-[8px] bg-nav-raised p-2">
        {iconUrl ? (
          <img
            src={iconUrl}
            alt=""
            aria-hidden
            loading="lazy"
            decoding="async"
            className="size-4 shrink-0 rounded-[2px] object-cover"
          />
        ) : (
          <IconTrophy size={16} className="text-brand" aria-hidden />
        )}
      </span>
      <div className="flex min-w-0 flex-col gap-0.5">
        <p className="truncate text-[13px] font-medium text-nav-text">{name}</p>
        {date ? (
          <p className="truncate text-[12px] text-dimmed-1">{date}</p>
        ) : null}
      </div>
    </div>
  );
}
