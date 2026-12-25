import { useTranslation } from "@repo/locales";
import { DesktopDetailsButton } from "./DesktopDetailsButton";
import styles from "./DesktopTeaser.module.css";
import { DesktopWindow } from "./DesktopWindow";

/** Landing section that leads to the desktop app's page. */
export const DesktopTeaser = () => {
  const { t } = useTranslation();

  return (
    <section className={styles.section} aria-labelledby="landing-desktop">
      <div className={styles.panel}>
        <div className={styles.copy}>
          <p className={styles.eyebrow}>{t("desktop.teaser.eyebrow")}</p>
          <h2 id="landing-desktop" className={styles.title}>
            {t("desktop.teaser.title")}
          </h2>
          <p className={styles.description}>
            {t("desktop.teaser.description")}
          </p>
          <DesktopDetailsButton />
        </div>
        <div className={styles.visual}>
          <DesktopWindow
            alt={t("desktop.hero.imageAlt")}
            sizes="(max-width: 62em) 100vw, 1000px"
          />
        </div>
      </div>
    </section>
  );
};
