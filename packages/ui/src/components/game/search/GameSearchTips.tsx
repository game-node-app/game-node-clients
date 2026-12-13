import { BoxProps, Group, Text } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { IconBulb } from "@tabler/icons-react";
import { useState, useSyncExternalStore } from "react";

const TIPS = ["game.searchTips.pressHold", "game.searchTips.acronym"] as const;

const subscribe = () => () => {};

const GameSearchTips = ({ ...others }: BoxProps) => {
  const { t } = useTranslation();
  const [tip] = useState(() => TIPS[Math.floor(Math.random() * TIPS.length)]);
  // Random content stays out of server rendering and the hydration pass, but is
  // there from the first render on client navigations.
  const isClient = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

  if (!isClient) return null;

  return (
    <Group
      wrap={"nowrap"}
      align={"flex-start"}
      gap={6}
      className={"w-full text-dimmed"}
      {...others}
    >
      <IconBulb size={14} className={"mt-px shrink-0"} aria-hidden />
      <Text className={"text-start text-xs text-dimmed"}>
        {t("game.labels.tip")}: {t(tip)}
      </Text>
    </Group>
  );
};

export { GameSearchTips };
