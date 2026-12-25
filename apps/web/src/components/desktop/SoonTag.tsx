import { useTranslation } from "@repo/locales";
import styles from "./SoonTag.module.css";

/** "Coming soon" tag shown beside links to the desktop app. */
export const SoonTag = () => {
  const { t } = useTranslation();
  return <span className={styles.tag}>{t("desktop.soon")}</span>;
};
