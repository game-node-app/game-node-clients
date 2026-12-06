import type { ComponentType, ReactNode } from "react";
import { Menu } from "@mantine/core";
import type { IconProps } from "@tabler/icons-react";
import {
  IconCalendar,
  IconCalendarEvent,
  IconCategory,
  IconCheck,
  IconCircleCheck,
  IconDeviceGamepad2,
  IconFolder,
  IconLayoutGrid,
} from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import { cn } from "#@/util";
import {
  LIBRARY_GROUP_OPTIONS,
  type LibraryGroupBy,
} from "#@/components/library/state/presets";
import {
  LIBRARY_MENU_DROPDOWN_CLASS,
  LIBRARY_MENU_ITEM_ACTIVE_CLASS,
  LIBRARY_MENU_ITEM_CLASS,
  LIBRARY_MENU_LABEL_CLASS,
} from "./menuStyles";

const GROUP_ICONS: Record<LibraryGroupBy, ComponentType<IconProps>> = {
  status: IconCircleCheck,
  platform: IconDeviceGamepad2,
  releaseYear: IconCalendar,
  finishYear: IconCalendarEvent,
  genre: IconCategory,
  collection: IconFolder,
};

export interface LibraryGroupMenuProps {
  group: LibraryGroupBy | undefined;
  onChange: (group: LibraryGroupBy | undefined) => void;
  /** Toolbar trigger; the menu owns the popup. */
  children: ReactNode;
}

/**
 * W7 "Agrupar": no grouping plus the six section kinds. The section counts and
 * lazy loading belong to `content/LibraryGroupedSections`.
 */
export function LibraryGroupMenu({
  group,
  onChange,
  children,
}: LibraryGroupMenuProps) {
  const { t } = useTranslation();

  const options: {
    value: LibraryGroupBy | undefined;
    label: string;
    icon: ComponentType<IconProps>;
  }[] = [
    {
      value: undefined,
      label: t("library.group.none"),
      icon: IconLayoutGrid,
    },
    ...LIBRARY_GROUP_OPTIONS.map((option) => ({
      value: option.value,
      label: t(option.labelKey as never),
      icon: GROUP_ICONS[option.value],
    })),
  ];

  return (
    <Menu
      position="bottom-start"
      width={240}
      withinPortal
      shadow="xl"
      classNames={{ dropdown: LIBRARY_MENU_DROPDOWN_CLASS }}
    >
      <Menu.Target>{children}</Menu.Target>
      <Menu.Dropdown>
        <Menu.Label className={LIBRARY_MENU_LABEL_CLASS}>
          {t("library.group.section")}
        </Menu.Label>
        {options.map((option) => {
          const Icon = option.icon;
          const selected = group === option.value;
          return (
            <Menu.Item
              key={option.value ?? "none"}
              onClick={() => onChange(option.value)}
              leftSection={<Icon size={16} aria-hidden />}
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
              {option.label}
            </Menu.Item>
          );
        })}
      </Menu.Dropdown>
    </Menu>
  );
}
