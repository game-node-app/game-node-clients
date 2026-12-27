import { useTranslation } from "@repo/locales";
import styles from "./Desktop.module.css";
import { DESKTOP_GITHUB_URL } from "./desktopAssets";

const LEDGER = [
  {
    title: "desktop.privacy.stays.title",
    items: [
      "desktop.privacy.stays.sessions",
      "desktop.privacy.stays.notes",
      "desktop.privacy.stays.saves",
      "desktop.privacy.stays.logins",
    ],
  },
  {
    title: "desktop.privacy.goes.title",
    items: [
      "desktop.privacy.goes.ids",
      "desktop.privacy.goes.library",
      "desktop.privacy.goes.total",
      "desktop.privacy.goes.captures",
    ],
  },
] as const;

export const DesktopPrivacy = () => {
  const { t } = useTranslation();

  return (
    <section className={styles.section} aria-labelledby="desktop-privacy">
      <div className={styles.shell}>
        <div className={styles.splitHeader}>
          <h2 id="desktop-privacy" className={styles.title}>
            {t("desktop.privacy.title")}
          </h2>
          <p className={styles.lede}>{t("desktop.privacy.description")}</p>
        </div>
        <div className={styles.ledger}>
          {LEDGER.map(({ title, items }) => (
            <div key={title}>
              <h3 className={styles.ledgerTitle}>{t(title)}</h3>
              <ul>
                {items.map((item) => (
                  <li key={item}>{t(item)}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className={styles.source}>{t("desktop.privacy.updates")}</p>
        <p className={styles.source}>
          {t("desktop.privacy.source")}{" "}
          <a
            href={DESKTOP_GITHUB_URL}
            target="_blank"
            rel="noreferrer noopener"
          >
            {t("desktop.privacy.sourceLink")}
          </a>
        </p>
      </div>
    </section>
  );
};
