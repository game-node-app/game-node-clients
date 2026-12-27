import { useTranslation } from "@repo/locales";
import styles from "./Desktop.module.css";
import { useDesktopScreens } from "./desktopAssets";

const TOPICS = ["emulators", "proton"] as const;

/** Games that come from no store: emulated ones, and Proton on Linux. */
export const DesktopBeyond = () => {
  const { t } = useTranslation();
  const screen = useDesktopScreens();

  return (
    <section className={styles.section} aria-labelledby="desktop-beyond">
      <div className={styles.shell}>
        <h2 id="desktop-beyond" className={styles.title}>
          {t("desktop.beyond.title")}
        </h2>
        <div className={`${styles.extras} ${styles.beyond}`}>
          {TOPICS.map((id) => (
            <article key={id} className={styles.extra}>
              <div className={styles.extraCopy}>
                <h3 className={styles.cardTitle}>
                  {t(`desktop.beyond.${id}.title`)}
                </h3>
                <p className={styles.cardText}>
                  {t(`desktop.beyond.${id}.description`)}
                </p>
              </div>
              <div className={styles.extraVisual}>
                <img
                  {...screen(id)}
                  alt={t(`desktop.beyond.${id}.alt`)}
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
