import { useTranslation } from "@repo/locales";
import styles from "./NewTag.module.css";

/** "New" tag shown beside the news of the desktop app. */
export const NewTag = () => {
  const { t } = useTranslation();
  return <span className={styles.tag}>{t("desktop.new")}</span>;
};
