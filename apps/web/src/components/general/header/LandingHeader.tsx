import { Anchor, Button, Container, Group, Menu } from "@mantine/core";
import Link from "next/link";
import { useRouter } from "next/router";
import { useTranslation } from "@repo/locales";
import { SoonTag } from "@/components/desktop/SoonTag";
import styles from "@/components/general/header/LandingHeader.module.css";

const LandingHeader = () => {
  const { t } = useTranslation();
  const { pathname } = useRouter();
  const links = [
    { href: "/about", label: t("landing.presentation.about") },
    { href: "/premium", label: t("landing.presentation.premium") },
    { href: "/mcp", label: t("mcp.title") },
    { href: "/desktop", label: t("desktop.nav"), soon: true },
    { href: "/downloads", label: t("landing.presentation.downloads") },
    { href: "/blog", label: t("landing.presentation.blog") },
  ];
  return (
    <Container component="header" size={1302} py={32}>
      <Group justify="space-between" wrap="nowrap">
        <Group className={styles.start} wrap="nowrap">
          <Link href="/" aria-label="GameNode">
            <img
              src="/img/landing/41a07.svg"
              width={85}
              height={36}
              alt="GameNode"
            />
          </Link>
          <Group
            component="nav"
            visibleFrom="md"
            className={styles.nav}
            aria-label={t("landing.presentation.menu")}
          >
            {links.map(({ href, label, soon }) => (
              <Anchor
                component={Link}
                c="var(--gn-text)"
                size="sm"
                href={href}
                key={href}
                aria-current={href === pathname ? "page" : undefined}
                className={href === pathname ? styles.active : undefined}
              >
                {label}
                {soon && (
                  <>
                    {" "}
                    <SoonTag />
                  </>
                )}
              </Anchor>
            ))}
          </Group>
        </Group>
        <Group gap="sm" wrap="nowrap">
          <Button
            component={Link}
            href="/home"
            prefetch={false}
            variant="outline"
            color="gray"
            size="xs"
            visibleFrom="sm"
          >
            {t("landing.presentation.signup")}
          </Button>
          <Button
            component={Link}
            href="/home"
            prefetch={false}
            variant="outline"
            color="gray"
            size="xs"
          >
            {t("landing.presentation.login")}
          </Button>
          <Menu>
            <Menu.Target>
              <Button hiddenFrom="md" variant="subtle" color="gray" size="xs">
                {t("landing.presentation.menu")}
              </Button>
            </Menu.Target>
            <Menu.Dropdown>
              {links.map(({ href, label, soon }) => (
                <Menu.Item
                  component={Link}
                  href={href}
                  key={href}
                  aria-current={href === pathname ? "page" : undefined}
                  className={href === pathname ? styles.active : undefined}
                >
                  {label}
                  {soon && (
                    <>
                      {" "}
                      <SoonTag />
                    </>
                  )}
                </Menu.Item>
              ))}
              <Menu.Item component={Link} href="/home" prefetch={false}>
                {t("landing.presentation.signup")}
              </Menu.Item>
            </Menu.Dropdown>
          </Menu>
        </Group>
      </Group>
    </Container>
  );
};
export { LandingHeader };
