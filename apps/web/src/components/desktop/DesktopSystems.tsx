import { useTranslation } from "@repo/locales";
import styles from "./Desktop.module.css";
import { SystemSupport } from "./SystemSupport";

/** What the app does on each system: first what both have. */
const FEATURES = [
  { id: "playtime", windows: true, linux: true },
  { id: "duplicates", windows: true, linux: true },
  { id: "offline", windows: true, linux: true },
  { id: "saves", windows: true, linux: true },
  { id: "captures", windows: true, linux: true },
  { id: "tray", windows: true, linux: true },
  { id: "updates", windows: true, linux: true },
  { id: "systemCaptures", windows: true, linux: false },
  { id: "optiscaler", windows: true, linux: false },
  { id: "proton", windows: false, linux: true },
  { id: "steamCompat", windows: false, linux: true },
] as const;

export const DesktopSystems = () => {
  const { t } = useTranslation();

  return (
    <section className={styles.section} aria-labelledby="desktop-systems">
      <div className={styles.shell}>
        <div className={styles.splitHeader}>
          <h2 id="desktop-systems" className={styles.title}>
            {t("desktop.systems.title")}
          </h2>
          <p className={styles.lede}>{t("desktop.systems.description")}</p>
        </div>
        <table className={`${styles.stores} ${styles.features}`}>
          <thead>
            <tr>
              <th scope="col">{t("desktop.systems.feature")}</th>
              <th scope="col">{t("desktop.stores.columns.windows")}</th>
              <th scope="col">{t("desktop.stores.columns.linux")}</th>
            </tr>
          </thead>
          <tbody>
            {FEATURES.map(({ id, windows, linux }) => (
              <tr key={id}>
                <th scope="row">{t(`desktop.systems.rows.${id}`)}</th>
                <SystemSupport supported={windows} />
                <SystemSupport supported={linux} />
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};
