import { useTranslation } from "@repo/locales";
import {
  IconDeviceGamepad,
  IconFolder,
  IconPackage,
  IconPuzzle,
} from "@tabler/icons-react";
import styles from "./Desktop.module.css";
import { SystemSupport } from "./SystemSupport";

const storeIcon = (file: string) => (
  <img
    src={`/img/landing/${file}`}
    width={28}
    height={28}
    alt=""
    loading="lazy"
  />
);

/** What each edition reads, from the plugins of the desktop app. */
const SOURCES = [
  { id: "steam", icon: storeIcon("780e4.svg"), windows: true, linux: true },
  { id: "epic", icon: storeIcon("317b0.svg"), windows: true, linux: true },
  { id: "gog", icon: storeIcon("b5a83.svg"), windows: true, linux: false },
  { id: "xbox", icon: storeIcon("24331.svg"), windows: true, linux: false },
  { id: "drmFree", icon: <IconFolder />, windows: true, linux: true },
  { id: "emulators", icon: <IconDeviceGamepad />, windows: true, linux: true },
  { id: "heroic", icon: <IconPuzzle />, windows: false, linux: true },
  { id: "packages", icon: <IconPackage />, windows: false, linux: true },
] as const;

export const DesktopStores = () => {
  const { t } = useTranslation();

  return (
    <section className={styles.section} aria-labelledby="desktop-stores">
      <div className={styles.shell}>
        <div className={styles.splitHeader}>
          <h2 id="desktop-stores" className={styles.title}>
            {t("desktop.stores.title")}
          </h2>
          <p className={styles.lede}>{t("desktop.stores.description")}</p>
        </div>
        <table className={styles.stores}>
          <thead>
            <tr>
              <th scope="col">{t("desktop.stores.columns.source")}</th>
              <th scope="col">{t("desktop.stores.columns.windows")}</th>
              <th scope="col">{t("desktop.stores.columns.linux")}</th>
            </tr>
          </thead>
          <tbody>
            {SOURCES.map(({ id, icon, windows, linux }) => (
              <tr key={id}>
                <th scope="row">
                  <span className={styles.storeIcon} aria-hidden>
                    {icon}
                  </span>
                  <span className={styles.storeName}>
                    {t(`desktop.stores.rows.${id}.name`)}
                  </span>
                  <span className={styles.storeDetail}>
                    {t(`desktop.stores.rows.${id}.detail`)}
                  </span>
                </th>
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
