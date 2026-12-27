import { useTranslation } from "@repo/locales";
import { LandingHeader } from "@/components/general/header/LandingHeader";
import styles from "./Desktop.module.css";
import { DesktopDownloadButtons } from "./DesktopDownloadButtons";
import type { DesktopReleaseProps } from "./desktopRelease";
import { DesktopWindow } from "./DesktopWindow";

export const DesktopHero = ({ release }: DesktopReleaseProps) => {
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
            <DesktopDownloadButtons release={release} />
          </div>
          <p className={styles.heroNote}>
            {release.version
              ? t("desktop.hero.noteVersion", { version: release.version })
              : t("desktop.hero.note")}
          </p>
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
