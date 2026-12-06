import type { ComponentType } from "react";
import { Menu } from "@mantine/core";
import type { IconProps } from "@tabler/icons-react";
import {
  IconArchive,
  IconBookmark,
  IconCheck,
  IconChevronDown,
  IconCircleCheck,
  IconDeviceGamepad2,
  IconHistory,
} from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import {
  LIBRARY_MENU_DROPDOWN_CLASS,
  LIBRARY_MENU_ITEM_ACTIVE_CLASS,
  LIBRARY_MENU_ITEM_CLASS,
} from "#@/components/library/desktop/menuStyles";
import {
  LIBRARY_ENTRY_STATUSES,
  type LibraryEntryStatus,
} from "#@/components/library/state";
import { LibraryStatusDot } from "#@/components/library/primitives/LibraryStatusDot";
import { cn } from "#@/util";

export interface EntryStatusSelectProps {
  value: LibraryEntryStatus;
  onChange: (status: LibraryEntryStatus) => void;
  disabled?: boolean;
  size?: "desktop" | "mobile";
  fullWidth?: boolean;
  className?: string;
}

interface StatusSelectTokens {
  icon: ComponentType<IconProps>;
  /**
   * Trigger painted in the active status' own colour (Figma R0: the top
   * selector shows the "Concluído" green instead of the brand orange).
   */
  trigger: string;
}

const STATUS_SELECT_TOKENS: Record<LibraryEntryStatus, StatusSelectTokens> = {
  playing: {
    icon: IconDeviceGamepad2,
    trigger: "border-brand bg-nav-accent-subtle text-brand",
  },
  finished: {
    icon: IconCircleCheck,
    trigger:
      "border-status-success-text bg-[color-mix(in_srgb,var(--gn-status-success-text)_12%,var(--gn-paper-0))] text-status-success-text",
  },
  planned: {
    icon: IconBookmark,
    trigger: "border-nav-border bg-nav-raised text-nav-text",
  },
  dropped: {
    icon: IconArchive,
    trigger:
      "border-status-danger-text bg-[color-mix(in_srgb,var(--gn-status-danger-text)_10%,var(--gn-paper-0))] text-status-danger-text",
  },
  ongoing: {
    icon: IconHistory,
    trigger:
      "border-status-warning-text bg-[color-mix(in_srgb,var(--gn-status-warning-text)_10%,var(--gn-paper-0))] text-status-warning-text",
  },
};

/**
 * Figma W9′ `Status select`: the panel's status trigger, painted in the active
 * status' colour, opening the five library statuses with their dot and a
 * checkmark on the current one.
 */
export function EntryStatusSelect({
  value,
  onChange,
  disabled = false,
  size = "desktop",
  fullWidth = false,
  className,
}: EntryStatusSelectProps) {
  const { t } = useTranslation();
  const tokens = STATUS_SELECT_TOKENS[value];
  const StatusIcon = tokens.icon;

  return (
    <div
      className={cn("min-w-0", fullWidth ? "w-full" : "w-fit", className)}
      data-slot="entry-status-select"
    >
      <Menu
        position="bottom-start"
        width={220}
        withinPortal
        shadow="xl"
        // Above the Ionic overlay (20000+) when the panel is a mobile sheet.
        zIndex={30000}
        classNames={{ dropdown: LIBRARY_MENU_DROPDOWN_CLASS }}
      >
        <Menu.Target>
          <button
            type="button"
            aria-label={`${t("library.actions.changeStatus")}: ${t(`library.status.${value}`)}`}
            aria-haspopup="menu"
            disabled={disabled}
            className={cn(
              "inline-flex min-w-0 items-center gap-2 border font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:cursor-not-allowed disabled:opacity-60",
              size === "mobile"
                ? "h-11 rounded-[10px] pl-3.5 pr-3 text-[15px] leading-none"
                : "h-9 rounded-[8px] pl-3 pr-2.5 text-[14px] leading-none",
              fullWidth && "flex w-full",
              tokens.trigger,
            )}
            data-slot="entry-status-select-trigger"
            data-status={value}
          >
            <StatusIcon size={16} aria-hidden className="shrink-0" />
            <span className="min-w-0 truncate">
              {t(`library.status.${value}`)}
            </span>
            <span className="flex-1" aria-hidden />
            <IconChevronDown size={14} aria-hidden className="shrink-0" />
          </button>
        </Menu.Target>
        <Menu.Dropdown data-slot="entry-status-select-menu">
          {LIBRARY_ENTRY_STATUSES.map((status) => {
            const selected = status === value;

            return (
              <Menu.Item
                key={status}
                onClick={() => onChange(status)}
                leftSection={<LibraryStatusDot status={status} size={8} />}
                rightSection={
                  selected ? (
                    <IconCheck size={16} className="text-brand" aria-hidden />
                  ) : undefined
                }
                className={cn(
                  LIBRARY_MENU_ITEM_CLASS,
                  selected && LIBRARY_MENU_ITEM_ACTIVE_CLASS,
                )}
                data-selected={selected || undefined}
              >
                {t(`library.status.${status}`)}
              </Menu.Item>
            );
          })}
        </Menu.Dropdown>
      </Menu>
    </div>
  );
}
