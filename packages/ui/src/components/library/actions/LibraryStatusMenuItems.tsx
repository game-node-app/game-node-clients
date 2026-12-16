import { Menu } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { IconCheck } from "@tabler/icons-react";
import type { ReactNode } from "react";
import {
  LIBRARY_ENTRY_STATUSES,
  type LibraryEntryStatus,
} from "#@/components/library/state";
import { LibraryStatusDot } from "#@/components/library/primitives/LibraryStatusDot";
import { cn } from "#@/util";
import { HOTKEYS } from "#@/util/hotkeys";

/** Figma shortcut hint: h18, 1px border, 11px medium label. */
export function LibraryShortcutHint({ children }: { children: ReactNode }) {
  return (
    <kbd
      className="inline-flex h-[18px] min-w-[18px] items-center justify-center rounded border border-nav-border bg-nav-raised px-[5px] text-[11px] font-medium leading-none text-nav-muted"
      data-slot="library-shortcut-hint"
    >
      {children}
    </kbd>
  );
}

export interface LibraryStatusMenuItemsProps {
  /** Current entry status; omitted for a bulk action without a single value. */
  value?: LibraryEntryStatus;
  onSelect: (status: LibraryEntryStatus) => void;
  /** Shows the `1`–`5` hints (cover menu and quick actions). */
  showShortcuts?: boolean;
  disabled?: boolean;
}

/**
 * The five status options shared by the status submenu, the cover status
 * dropdown and the mobile quick actions. The current status keeps an
 * accent-subtle row and a trailing check, as in Figma "Menu da capa".
 */
export function LibraryStatusMenuItems({
  value,
  onSelect,
  showShortcuts = true,
  disabled = false,
}: LibraryStatusMenuItemsProps) {
  const { t } = useTranslation();

  return (
    <>
      {LIBRARY_ENTRY_STATUSES.map((status, index) => {
        const isCurrent = value != null && status === value;

        return (
          <Menu.Item
            key={status}
            disabled={disabled}
            onClick={() => onSelect(status)}
            leftSection={<LibraryStatusDot status={status} size={16} />}
            rightSection={
              isCurrent ? (
                <IconCheck size={16} aria-hidden />
              ) : showShortcuts ? (
                <LibraryShortcutHint>
                  {HOTKEYS.library.statuses[index]}
                </LibraryShortcutHint>
              ) : undefined
            }
            className={cn(
              isCurrent && "bg-nav-accent-subtle hover:bg-nav-accent-subtle",
            )}
            data-slot="library-status-menu-item"
            data-status={status}
          >
            {t(`library.status.${status}`)}
          </Menu.Item>
        );
      })}
    </>
  );
}
