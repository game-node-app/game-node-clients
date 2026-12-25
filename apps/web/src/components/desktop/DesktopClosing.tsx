import { Button } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import Link from "next/link";
import styles from "./Desktop.module.css";

export const DesktopClosing = () => {
  const { t } = useTranslation();

  return (
    <section className={styles.closing} aria-labelledby="desktop-closing">
      <div className={styles.shell}>
        <h2 id="desktop-closing" className={styles.closingTitle}>
          {t("desktop.closing.title")}
        </h2>
        <p className={styles.lede}>{t("desktop.closing.description")}</p>
        <div className={styles.actions}>
          <Button
            component={Link}
            href="/home"
            prefetch={false}
            size="md"
            radius={8}
          >
            {t("desktop.closing.account")}
          </Button>
          <Button
            component={Link}
            href="/downloads"
            variant="default"
            size="md"
            radius={8}
          >
            {t("desktop.closing.downloads")}
          </Button>
        </div>
      </div>
    </section>
  );
};
