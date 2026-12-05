import { Menu } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { IconChevronRight, IconCircleCheck } from "@tabler/icons-react";
import type { LibraryEntryStatus } from "#@/components/library/state";
import { LibraryStatusMenuItems } from "./LibraryStatusMenuItems";

export interface LibraryStatusSubmenuProps {
  /** Current entry status; marked in the list. */
  value: LibraryEntryStatus;
  onSelect: (status: LibraryEntryStatus) => void;
  disabled?: boolean;
}

/**
 * "Mudar status" submenu of the cover/context menu: the five statuses with the
 * `1`–`5` hints and a check on the current one (Figma "Menu da capa").
 * Meant to be rendered inside an existing `Menu.Dropdown`.
 */
export function LibraryStatusSubmenu({
  value,
  onSelect,
  disabled = false,
}: LibraryStatusSubmenuProps) {
  const { t } = useTranslation();

  return (
    <Menu.Sub
      position="right-start"
      openDelay={120}
      closeDelay={180}
      withinPortal
    >
      <Menu.Sub.Target>
        <Menu.Sub.Item
          leftSection={<IconCircleCheck size={16} />}
          rightSection={<IconChevronRight size={14} aria-hidden />}
          disabled={disabled}
          data-slot="library-status-submenu-trigger"
        >
          {t("library.actions.changeStatus")}
        </Menu.Sub.Item>
      </Menu.Sub.Target>
      <Menu.Sub.Dropdown miw={210}>
        <LibraryStatusMenuItems
          value={value}
          onSelect={onSelect}
          disabled={disabled}
        />
      </Menu.Sub.Dropdown>
    </Menu.Sub>
  );
}
