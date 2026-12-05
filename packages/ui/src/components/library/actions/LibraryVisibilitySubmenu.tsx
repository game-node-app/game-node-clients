import { Menu } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { IconChevronRight, IconEye } from "@tabler/icons-react";
import type { LibraryVisibilityLevel } from "#@/components/collection/collection-entry/visibility/LibraryVisibilityLevel";
import { LibraryVisibilityMenuItems } from "./LibraryVisibilityMenuItems";

export interface LibraryVisibilitySubmenuProps {
  /** Current entry visibility; marked in the list. */
  value: LibraryVisibilityLevel;
  onSelect: (visibility: LibraryVisibilityLevel) => void;
  disabled?: boolean;
}

/**
 * "Visibilidade" submenu of the cover/context menu (public, followers,
 * private) with a check on the current level.
 * Meant to be rendered inside an existing `Menu.Dropdown`.
 */
export function LibraryVisibilitySubmenu({
  value,
  onSelect,
  disabled = false,
}: LibraryVisibilitySubmenuProps) {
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
          leftSection={<IconEye size={16} />}
          rightSection={<IconChevronRight size={14} aria-hidden />}
          disabled={disabled}
          data-slot="library-visibility-submenu-trigger"
        >
          {t("library.actions.visibility")}
        </Menu.Sub.Item>
      </Menu.Sub.Target>
      <Menu.Sub.Dropdown miw={210}>
        <LibraryVisibilityMenuItems
          value={value}
          onSelect={onSelect}
          disabled={disabled}
        />
      </Menu.Sub.Dropdown>
    </Menu.Sub>
  );
}
