import { Button } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { IconBrandDiscord, IconBrandGithub } from "@tabler/icons-react";
import { LandingHeader } from "@/components/general/header/LandingHeader";
import styles from "./Desktop.module.css";
import { DESKTOP_GITHUB_URL, DISCORD_URL } from "./desktopAssets";
import { DesktopWindow } from "./DesktopWindow";

export const DesktopHero = () => {
  const { t } = useTranslation();

  return (
    <div className={styles.hero}>
      <img
        className={styles.heroArt}
        src="/img/landing/hero-background.webp"
        width={1440}
        height={1080}
        alt=""
        fetchPriority="high"
      />
      <LandingHeader />
      <div className={styles.shell}>
        <div className={styles.heroCopy}>
          <p className={styles.status}>{t("desktop.hero.status")}</p>
          <h1 className={styles.heroTitle}>{t("desktop.hero.title")}</h1>
          <p className={styles.heroDescription}>
            {t("desktop.hero.description")}
          </p>
          <div className={styles.actions}>
            <Button
              component="a"
              href={DISCORD_URL}
              target="_blank"
              rel="noreferrer noopener"
              size="md"
              radius={8}
              leftSection={<IconBrandDiscord size={20} aria-hidden />}
            >
              {t("desktop.actions.discord")}
            </Button>
            <Button
              component="a"
              href={DESKTOP_GITHUB_URL}
              target="_blank"
              rel="noreferrer noopener"
              variant="default"
              size="md"
              radius={8}
              leftSection={<IconBrandGithub size={20} aria-hidden />}
            >
              {t("desktop.actions.github")}
            </Button>
          </div>
          <p className={styles.heroNote}>{t("desktop.hero.note")}</p>
        </div>
        <DesktopWindow
          className={styles.heroWindow}
          alt={t("desktop.hero.imageAlt")}
          sizes="(max-width: 1302px) 100vw, 1270px"
          priority
        />
      </div>
    </div>
  );
};
