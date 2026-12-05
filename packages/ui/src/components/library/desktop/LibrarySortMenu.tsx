import type { ComponentType, ReactNode } from "react";
import { Menu } from "@mantine/core";
import type { IconProps } from "@tabler/icons-react";
import {
  IconArrowsSort,
  IconCalendar,
  IconCalendarEvent,
  IconCheck,
  IconClock,
  IconHistory,
  IconSortAscending,
  IconSortAscendingLetters,
  IconSortDescending,
  IconStarFilled,
} from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import { cn } from "#@/util";
import {
  LIBRARY_SORT_OPTIONS,
  type LibrarySortDirection,
  type LibrarySortKey,
} from "#@/components/library/state/presets";
import {
  LIBRARY_MENU_DIVIDER_CLASS,
  LIBRARY_MENU_DROPDOWN_CLASS,
  LIBRARY_MENU_ITEM_ACTIVE_CLASS,
  LIBRARY_MENU_ITEM_CLASS,
  LIBRARY_MENU_LABEL_CLASS,
} from "./menuStyles";

const SORT_ICONS: Record<LibrarySortKey, ComponentType<IconProps>> = {
  addedDate: IconCalendar,
  lastActivity: IconHistory,
  releaseDate: IconCalendarEvent,
  title: IconSortAscendingLetters,
  rating: IconStarFilled,
  playtime: IconClock,
  userCustom: IconArrowsSort,
};

export interface LibrarySortMenuProps {
  sort: LibrarySortKey;
  direction: LibrarySortDirection;
  /** `userCustom` only exists inside a collection listing. */
  inCollection: boolean;
  onSelect: (sort: LibrarySortKey) => void;
  onDirectionChange: (direction: LibrarySortDirection) => void;
  /** Toolbar trigger; the menu owns the popup. */
  children: ReactNode;
}

/**
 * W7 "Ordenar": one sort key at a time, the direction as a separate section.
 * "Ordem personalizada" is disabled outside collections with the "Coleções"
 * hint. Switching keys applies the key's default direction.
 */
export function LibrarySortMenu({
  sort,
  direction,
  inCollection,
  onSelect,
  onDirectionChange,
  children,
}: LibrarySortMenuProps) {
  const { t } = useTranslation();

  return (
    <Menu
      position="bottom-start"
      width={260}
      withinPortal
      shadow="xl"
      classNames={{ dropdown: LIBRARY_MENU_DROPDOWN_CLASS }}
    >
      <Menu.Target>{children}</Menu.Target>
      <Menu.Dropdown>
        <Menu.Label className={LIBRARY_MENU_LABEL_CLASS}>
          {t("library.sort.section")}
        </Menu.Label>
        {LIBRARY_SORT_OPTIONS.map((option) => {
          const Icon = SORT_ICONS[option.value];
          const selected = sort === option.value;
          const disabled = option.collectionOnly === true && !inCollection;

          return (
            <Menu.Item
              key={option.value}
              disabled={disabled}
              onClick={() => {
                onSelect(option.value);
              }}
              leftSection={<Icon size={16} aria-hidden />}
              rightSection={
                disabled ? (
                  <span className="text-xs text-dimmed-1">
                    {t("library.sort.hints.collectionsOnly")}
                  </span>
                ) : selected ? (
                  <IconCheck size={16} className="text-brand" aria-hidden />
                ) : undefined
              }
              className={cn(
                LIBRARY_MENU_ITEM_CLASS,
                selected && LIBRARY_MENU_ITEM_ACTIVE_CLASS,
              )}
              data-selected={selected || undefined}
            >
              {t(option.labelKey as never)}
            </Menu.Item>
          );
        })}

        <Menu.Divider className={LIBRARY_MENU_DIVIDER_CLASS} />
        <Menu.Label className={LIBRARY_MENU_LABEL_CLASS}>
          {t("library.sort.direction")}
        </Menu.Label>
        {(
          [
            {
              value: "desc" as const,
              labelKey: "library.sort.descending",
              icon: IconSortDescending,
            },
            {
              value: "asc" as const,
              labelKey: "library.sort.ascending",
              icon: IconSortAscending,
            },
          ] satisfies {
            value: LibrarySortDirection;
            labelKey: string;
            icon: ComponentType<IconProps>;
          }[]
        ).map((option) => {
          const selected = direction === option.value;
          return (
            <Menu.Item
              key={option.value}
              onClick={() => onDirectionChange(option.value)}
              leftSection={<option.icon size={16} aria-hidden />}
              rightSection={
                selected ? (
                  <IconCheck size={16} className="text-brand" aria-hidden />
                ) : undefined
              }
              className={LIBRARY_MENU_ITEM_CLASS}
              data-selected={selected || undefined}
            >
              {t(option.labelKey as never)}
            </Menu.Item>
          );
        })}
      </Menu.Dropdown>
    </Menu>
  );
}
