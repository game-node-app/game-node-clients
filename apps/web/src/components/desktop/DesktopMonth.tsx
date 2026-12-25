import { useTranslation } from "@repo/locales";
import styles from "./Desktop.module.css";
import { useDesktopScreens } from "./desktopAssets";

/** The pictures the app makes of a month and of a session. */
export const DesktopMonth = () => {
  const { t } = useTranslation();
  const screen = useDesktopScreens();

  return (
    <section className={styles.section} aria-labelledby="desktop-month">
      <div className={styles.shell}>
        <div className={styles.splitHeader}>
          <h2 id="desktop-month" className={styles.title}>
            {t("desktop.month.title")}
          </h2>
          <p className={styles.lede}>{t("desktop.month.description")}</p>
        </div>
        <div className={styles.monthGrid}>
          <img
            {...screen("card-month")}
            className={styles.picture}
            alt={t("desktop.month.monthAlt")}
            loading="lazy"
            decoding="async"
          />
          <div className={styles.monthSide}>
            <div>
              <h3 className={styles.cardTitle}>
                {t("desktop.month.sessionTitle")}
              </h3>
              <p className={styles.cardText}>
                {t("desktop.month.sessionDescription")}
              </p>
            </div>
            <img
              {...screen("card-session")}
              className={styles.picture}
              alt={t("desktop.month.sessionAlt")}
              loading="lazy"
              decoding="async"
            />
          </div>
        </div>
      </div>
    </section>
  );
};
