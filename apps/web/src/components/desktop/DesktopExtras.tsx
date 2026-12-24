import { useTranslation } from "@repo/locales";
import styles from "./Desktop.module.css";
import { useDesktopScreens } from "./desktopAssets";

const EXTRAS = ["draw", "palette", "saves"] as const;

export const DesktopExtras = () => {
  const { t } = useTranslation();
  const screen = useDesktopScreens();

  return (
    <section className={styles.section} aria-labelledby="desktop-extras">
      <div className={styles.shell}>
        <h2 id="desktop-extras" className={styles.title}>
          {t("desktop.extras.title")}
        </h2>
        <div className={styles.extras}>
          {EXTRAS.map((id) => (
            <article key={id} className={styles.extra} data-extra={id}>
              <div className={styles.extraCopy}>
                <h3 className={styles.cardTitle}>
                  {t(`desktop.extras.${id}.title`)}
                </h3>
                <p className={styles.cardText}>
                  {t(`desktop.extras.${id}.description`)}
                </p>
              </div>
              <div className={styles.extraVisual}>
                <img
                  {...screen(id)}
                  alt={t(`desktop.extras.${id}.alt`)}
                  loading="lazy"
                  decoding="async"
                />
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
