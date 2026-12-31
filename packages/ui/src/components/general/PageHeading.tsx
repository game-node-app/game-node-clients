import type { TitleIconProps } from "#@/components/general/icons/title/TitleIcon";
import { cn } from "#@/util/cn";
import { Group, Title } from "@mantine/core";
import type { ComponentType } from "react";

interface Props {
  icon: ComponentType<TitleIconProps>;
  title: string;
  className?: string;
}

/** Page name with its title icon, for pages without a heading of their own. */
export function PageHeading({ icon: Icon, title, className }: Props) {
  return (
    <Group gap={10} wrap={"nowrap"} align={"center"} className={cn(className)}>
      <Icon size={32} />
      <Title order={1} size={"h2"}>
        {title}
      </Title>
    </Group>
  );
}
