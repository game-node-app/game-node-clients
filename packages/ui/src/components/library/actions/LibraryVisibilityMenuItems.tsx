import { Menu } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { IconCheck } from "@tabler/icons-react";
import type { LibraryVisibilityLevel } from "#@/components/collection/collection-entry/visibility/LibraryVisibilityLevel";
import { useLibraryVisibilityOptions } from "#@/components/collection/collection-entry/visibility/useLibraryVisibilityOptions";
import { cn } from "#@/util";

export interface LibraryVisibilityMenuItemsProps {
  /** Current entry visibility; omitted for a bulk action without a value. */
  value?: LibraryVisibilityLevel;
  onSelect: (visibility: LibraryVisibilityLevel) => void;
  disabled?: boolean;
}

/**
 * Public / followers / private options shared by the cover menu submenu and
 * the bulk visibility menu. Labels come from the existing entry visibility
 * copy so the whole product keeps one wording.
 */
export function LibraryVisibilityMenuItems({
  value,
  onSelect,
  disabled = false,
}: LibraryVisibilityMenuItemsProps) {
  const { t } = useTranslation();
  const options = useLibraryVisibilityOptions();

  return (
    <>
      {options.map((option) => {
        const isCurrent = value != null && option.value === value;
        const Icon = option.icon;

        return (
          <Menu.Item
            key={option.value}
            disabled={disabled}
            onClick={() => onSelect(option.value)}
            leftSection={<Icon size={16} />}
            rightSection={
              isCurrent ? <IconCheck size={16} aria-hidden /> : undefined
            }
            className={cn(
              isCurrent && "bg-nav-accent-subtle hover:bg-nav-accent-subtle",
            )}
            title={t("library.actions.visibility")}
            data-slot="library-visibility-menu-item"
            data-visibility={option.value}
          >
            {t(`library.actions.visibilityLevels.${option.value}`)}
          </Menu.Item>
        );
      })}
    </>
  );
}
