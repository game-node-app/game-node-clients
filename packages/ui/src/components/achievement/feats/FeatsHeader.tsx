import { TitleFeatsIcon } from "#@/components/general/icons/title/TitleFeatsIcon";
import { HeadingIcon } from "#@/components/general/HeadingIcon";
import { Link } from "#@/util";
import { Group, Stack, Text, Title } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { IconChevronRight } from "@tabler/icons-react";

export interface FeatsHeaderProps {
  userId: string;
}

/**
 * Breadcrumb, title and subtitle of the Feats page. The breadcrumb links back
 * to the viewed user's profile.
 */
const FeatsHeader = ({ userId }: FeatsHeaderProps) => {
  const { t } = useTranslation();

  return (
    <Stack gap={4}>
      <Group gap={8} wrap={"nowrap"}>
        <Link
          href={`/profile/${userId}`}
          className={
            "text-[13px] leading-normal text-quiet hover:text-foreground"
          }
        >
          {t("achievements.page.breadcrumbProfile")}
        </Link>
        <IconChevronRight size={14} className={"text-quiet"} />
        <Text fz={13} lh={"normal"} className={"text-bright"} fw={500}>
          {t("achievements.page.breadcrumbFeats")}
        </Text>
      </Group>
      <Group gap={10} wrap={"nowrap"} align={"center"}>
        <HeadingIcon icon={TitleFeatsIcon} className={"size-7 lg:size-8"} />
        <Title
          order={1}
          className={
            "text-[28px] font-bold leading-[34px] tracking-[-0.28px] text-foreground lg:text-[32px]"
          }
        >
          {t("achievements.page.title")}
        </Title>
      </Group>
      <Text fz={14} lh={"21px"} className={"text-soft"}>
        {t("achievements.page.subtitle")}
      </Text>
    </Stack>
  );
};

export { FeatsHeader };
