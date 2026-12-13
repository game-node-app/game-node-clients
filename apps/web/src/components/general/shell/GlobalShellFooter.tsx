import { ActionIcon, Flex, Text } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import {
  IconBrandDiscord,
  IconBrandGithub,
  IconBrandX,
} from "@tabler/icons-react";
import Link from "next/link";

type IFooterLink = { href: string; label: string; external?: boolean };

const GlobalShellFooter = () => {
  const { t } = useTranslation();
  const links: IFooterLink[] = [
    { label: t("navigation.about"), href: "/about" },
    { label: t("navigation.privacy"), href: "/privacy" },
    { label: t("navigation.terms"), href: "/tos" },
  ];

  const items = links.map((link) => {
    return (
      <Link
        key={link.label}
        href={link.href}
        prefetch={false}
        target={link.external ? "_blank" : undefined}
      >
        <Text c="dimmed">{link.label}</Text>
      </Link>
    );
  });

  return (
    <Flex
      className={
        "w-full p-2 px-4 justify-between lg:justify-end gap-3 lg:gap-5 h-full items-center overflow-x-auto"
      }
    >
      {items}
      <ActionIcon
        component="a"
        href="https://github.com/game-node-app"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="GitHub"
        size="lg"
        variant="default"
        radius="xl"
      >
        <IconBrandGithub size="1.05rem" stroke={1.5} />
      </ActionIcon>
      <ActionIcon
        component="a"
        href="https://discord.gg/3KKfabQE8R"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Discord"
        size="lg"
        variant="default"
        radius="xl"
      >
        <IconBrandDiscord size="1.05rem" stroke={1.5} />
      </ActionIcon>
      <ActionIcon
        component="a"
        href="https://x.com/gamenodeapp"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="X"
        size="lg"
        variant="default"
        radius="xl"
      >
        <IconBrandX size="1.05rem" stroke={1.5} />
      </ActionIcon>
    </Flex>
  );
};

export default GlobalShellFooter;