import { cn, Link, useRouter } from "#@/util";
import { ActionIcon, Box, Popover, Text } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { IconQuestionMark } from "@tabler/icons-react";
import { useBlogCategories } from "./hooks/useBlogCategories";

interface NavbarLink {
  label: string;
  href: string;
  /** Tag the link filters by; `undefined` for the home/archive entries. */
  tag?: string;
}

const BlogPostsNavHeader = () => {
  const { t } = useTranslation();
  const { pathname, query } = useRouter();
  const categories = useBlogCategories();
  const currentTag = query?.get("tag") ?? undefined;
  const isArchive =
    pathname === "/blog/archive" || pathname === "/blog/archive/";

  const links: NavbarLink[] = [
    { label: t("blog.nav.home"), href: "/blog" },
    { label: t("blog.nav.archive"), href: "/blog/archive" },
    ...categories.map(({ id, title }) => ({
      label: title,
      href: `/blog/archive?tag=${encodeURIComponent(id)}`,
      tag: id,
    })),
  ];

  const isActive = (link: NavbarLink) => {
    if (link.tag) {
      return isArchive && currentTag === link.tag;
    }
    if (link.href === "/blog/archive") {
      return isArchive && !currentTag;
    }
    return pathname === "/blog";
  };

  return (
    <div className="flex w-full items-center gap-2 border-b border-line">
      <nav
        aria-label={t("navigation.blog")}
        className={
          "flex min-w-0 flex-1 gap-6 flex-nowrap overflow-x-auto whitespace-nowrap [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        }
      >
        {links.map((config) => {
          const active = isActive(config);
          return (
            <Link
              key={config.href}
              href={config.href}
              replace={isArchive && config.href.startsWith("/blog/archive")}
              className={"min-h-min shrink-0"}
              aria-current={active ? "page" : undefined}
            >
              <Text
                size="sm"
                className={cn(
                  "border-b-2 py-3 font-semibold transition-colors",
                  active
                    ? "border-brand-5 text-foreground"
                    : "border-transparent text-dimmed hover:text-foreground",
                )}
              >
                {config.label}
              </Text>
            </Link>
          );
        })}
      </nav>
      {pathname === "/blog" && (
        <Popover position={"bottom-end"}>
          <Popover.Target>
            <ActionIcon
              variant="subtle"
              color="gray"
              className="shrink-0"
              aria-label={t("blog.about")}
            >
              <IconQuestionMark size={18} />
            </ActionIcon>
          </Popover.Target>
          <Popover.Dropdown>
            <Box className={"w-full max-w-60"}>
              <Text className={"text-wrap"}>{t("blog.disclaimer")}</Text>
              <Text className={"text-sm text-dimmed text-wrap"}>
                {t("blog.contentNotice")}
              </Text>
            </Box>
          </Popover.Dropdown>
        </Popover>
      )}
    </div>
  );
};

export { BlogPostsNavHeader };
