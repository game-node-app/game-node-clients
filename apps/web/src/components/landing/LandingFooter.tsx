import {
  Anchor,
  Box,
  Group,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { useTranslation } from "@repo/locales";
import Link from "next/link";
import styles from "@/components/landing/Landing.module.css";

const asset = (file: string) => `/img/landing/${file}`;

const LandingFooter = () => {
  const { t } = useTranslation();

  return (
    <Box component="footer" className={styles.footer}>
      <img
        className={styles.wordmark}
        src={asset("wordmark.svg")}
        width={1266}
        height={125}
        alt=""
        loading="lazy"
      />
      <Box className={styles.footerPanel}>
        <SimpleGrid cols={{ base: 1, md: 2 }} spacing={60}>
          <Stack gap={30}>
            <Title order={2} fz={25} maw={390}>
              {t("landing.presentation.footerTitle")}
            </Title>
            <Group mt={40}>
              <Anchor c="white" href="https://x.com/gamenodeapp">
                X
              </Anchor>
              <Anchor c="white" href="https://discord.gg/3KKfabQE8R">
                DISCORD
              </Anchor>
              <Text>INSTAGRAM</Text>
            </Group>
            <Text size="xs">{t("landing.presentation.copyright")}</Text>
          </Stack>
          <SimpleGrid cols={{ base: 2, sm: 3 }} spacing={24}>
            <Stack>
              <Text fw={600}>{t("landing.presentation.product")}</Text>
              <Anchor component={Link} href="/#features">
                {t("landing.presentation.features")}
              </Anchor>
              <Anchor component={Link} href="/premium">
                {t("landing.presentation.premium")}
              </Anchor>
              <Anchor component={Link} href="/mcp">
                GameNode + AI
              </Anchor>
              <Anchor component={Link} href="/desktop">
                GameNode Desktop
              </Anchor>
              <Anchor component={Link} href="/downloads">
                {t("landing.presentation.downloads")}
              </Anchor>
              <Anchor component={Link} href="/blog">
                Blog
              </Anchor>
              <Anchor href="https://discord.gg/3KKfabQE8R">
                {t("landing.presentation.help")}
              </Anchor>
            </Stack>
            <Stack>
              <Text fw={600}>GameNode</Text>
              <Anchor component={Link} href="/about">
                {t("landing.presentation.about")}
              </Anchor>
              <Anchor href="https://discord.gg/3KKfabQE8R">
                {t("landing.presentation.community")}
              </Anchor>
              <Anchor href="mailto:support@gamenode.app">
                {t("landing.presentation.contact")}
              </Anchor>
              <Anchor component={Link} href="/privacy">
                {t("landing.presentation.privacy")}
              </Anchor>
            </Stack>
            <Stack>
              <Text fw={600}>{t("landing.presentation.social")}</Text>
              <Anchor href="https://x.com/gamenodeapp">X / Twitter</Anchor>
              <Anchor href="https://discord.gg/3KKfabQE8R">Discord</Anchor>
              <Text>Instagram</Text>
            </Stack>
          </SimpleGrid>
        </SimpleGrid>
      </Box>
    </Box>
  );
};

export { LandingFooter };
