import { Link } from "#@/util";
import { Group, Text, Title } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { IconChevronRight } from "@tabler/icons-react";
import type { ComponentType } from "react";
import type { BlogSectionIconProps } from "./BlogSectionIcons";

interface Props {
  title: string;
  icon: ComponentType<BlogSectionIconProps>;
  /** Where "see more" leads; omitted where the section has no page of its own. */
  href?: string;
}

/** Section heading: the section's brand mark, an uppercase title and a "see more" link. */
const BlogPostsSectionHeader = ({ title, icon: Icon, href }: Props) => {
  const { t } = useTranslation();

  return (
    <Group className="justify-between flex-nowrap mb-5">
      <Group className="gap-2 flex-nowrap min-w-0">
        <Icon size={20} className="shrink-0 text-brand-5" />
        <Title
          order={2}
          className="text-foreground text-xl font-extrabold uppercase"
        >
          {title}
        </Title>
      </Group>
      {href && (
        <Link href={href} className="min-h-min">
          <Group className="gap-0.5 flex-nowrap text-dimmed">
            <Text size="sm" c="dimmed">
              {t("blog.buttons.seeMore")}
            </Text>
            <IconChevronRight size={16} />
          </Group>
        </Link>
      )}
    </Group>
  );
};

export { BlogPostsSectionHeader };
