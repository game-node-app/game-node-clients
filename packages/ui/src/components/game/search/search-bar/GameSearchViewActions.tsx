import { GameView, GameViewLayoutOption } from "#@/components";
import { Chip, Group } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { cn } from "#@/util";

interface Props {
  includeExtraContent: boolean;
  onExtraContentChange: (includeExtraContent: boolean) => void;
  onLayoutChange?: (layout: GameViewLayoutOption) => void;
  className?: string;
}

const GameSearchViewActions = ({
  includeExtraContent,
  onExtraContentChange,
  onLayoutChange,
  className,
}: Props) => {
  const { t } = useTranslation();
  return (
    <Group className={cn("w-full gap-sm", className)}>
      {onLayoutChange && (
        <GameView.LayoutSwitcher mode={"chip"} setLayout={onLayoutChange} />
      )}
      <Chip
        variant={"outline"}
        checked={includeExtraContent}
        onChange={onExtraContentChange}
        classNames={{
          label:
            "!border-transparent !bg-paper-1 data-[checked]:!border-brand/55 data-[checked]:!bg-brand/20 data-[checked]:!text-foreground",
        }}
      >
        {t("library.labels.showDLCs")}
      </Chip>
    </Group>
  );
};

export { GameSearchViewActions };
