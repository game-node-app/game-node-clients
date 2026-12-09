import { GameViewLayoutOption } from "#@/components";
import { GameViewContext } from "#@/components/game/view/GameView";
import { cn } from "#@/util";
import { Chip, Group, SegmentedControl } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import {
  IconCheck,
  IconLayoutColumns,
  IconLayoutList,
} from "@tabler/icons-react";
import { type ReactNode, useContext } from "react";

interface Props {
  includeExtraContent: boolean;
  onExtraContentChange: (includeExtraContent: boolean) => void;
  onLayoutChange?: (layout: GameViewLayoutOption) => void;
  className?: string;
}

const optionLabel = (icon: ReactNode, label: string) => (
  <span className={"inline-flex items-center gap-1.5"}>
    {icon}
    {label}
  </span>
);

/**
 * View options under the search input: the layout as a two-way switch (both
 * options visible, so it is clear what a tap does) and a toggle for DLCs and
 * extras that shows a check when it is on.
 */
const GameSearchViewActions = ({
  includeExtraContent,
  onExtraContentChange,
  onLayoutChange,
  className,
}: Props) => {
  const { t } = useTranslation();
  const { layout } = useContext(GameViewContext);

  return (
    <Group className={cn("w-full gap-sm", className)}>
      {onLayoutChange && (
        <SegmentedControl
          size={"sm"}
          aria-label={t("view.grid") + " / " + t("view.list")}
          value={layout}
          onChange={(value) => onLayoutChange(value as GameViewLayoutOption)}
          data={[
            {
              value: "grid",
              label: optionLabel(
                <IconLayoutColumns size={16} />,
                t("view.grid"),
              ),
            },
            {
              value: "list",
              label: optionLabel(<IconLayoutList size={16} />, t("view.list")),
            },
          ]}
        />
      )}
      <Chip
        variant={"outline"}
        size={"md"}
        checked={includeExtraContent}
        onChange={onExtraContentChange}
        icon={<IconCheck size={14} />}
        classNames={{
          label:
            "!rounded-lg !border-line !bg-paper-1 data-[checked]:!border-brand/55 data-[checked]:!bg-brand/20 data-[checked]:!text-foreground",
        }}
      >
        {t("library.labels.showDLCs")}
      </Chip>
    </Group>
  );
};

export { GameSearchViewActions };
