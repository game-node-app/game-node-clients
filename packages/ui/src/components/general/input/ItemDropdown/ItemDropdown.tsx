import { ItemDropdownEditButton } from "#@/components/general/input/ItemDropdown/ItemDropdownEditButton";
import { ItemDropdownRemoveButton } from "#@/components/general/input/ItemDropdown/ItemDropdownRemoveButton";
import { ItemDropdownReportButton } from "#@/components/general/input/ItemDropdown/ItemDropdownReportButton";
import { ItemDropdownShareButton } from "#@/components/general/input/ItemDropdown/ItemDropdownShareButton.tsx";
import { ActionIcon, ActionIconProps, Menu } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { IconDots } from "@tabler/icons-react";
import { PropsWithChildren, ReactNode } from "react";

export interface ItemDropdownProps extends PropsWithChildren {
  /** Size of the dots trigger. Defaults to the large one used by list cards. */
  size?: ActionIconProps["size"];
  /** Icon size of the dots trigger. */
  iconSize?: number;
  /** Replaces the default dots icon. */
  icon?: ReactNode;
  /** Contextual accessible name for the trigger (e.g. the review author). */
  ariaLabel?: string;
}

/**
 * Common component to build dropdown actions for specific components. <br>
 * <strong>Actual logic should be handled by componentes using this.</strong>
 * @param children
 * @constructor
 */
const ItemDropdown = ({
  children,
  size = "lg",
  iconSize = 30,
  ariaLabel,
  icon,
}: ItemDropdownProps) => {
  const { t } = useTranslation();
  return (
    <Menu shadow={"md"} width={200} position={"left"}>
      <Menu.Target>
        <ActionIcon
          variant="subtle"
          c="dimmed"
          size={size}
          aria-label={ariaLabel ?? t("common.actions")}
        >
          {icon ?? <IconDots size={iconSize} strokeWidth={3} />}
        </ActionIcon>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Label>{t("common.actions")}</Menu.Label>
        {children}
      </Menu.Dropdown>
    </Menu>
  );
};

ItemDropdown.EditButton = ItemDropdownEditButton;
ItemDropdown.RemoveButton = ItemDropdownRemoveButton;
ItemDropdown.ReportButton = ItemDropdownReportButton;
ItemDropdown.ShareButton = ItemDropdownShareButton;

export { ItemDropdown };
