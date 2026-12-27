import { Button } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { ThemeScope } from "@repo/ui";
import { IconBrandGooglePlay } from "@tabler/icons-react";
import Link from "next/link";
import { DesktopDetailsButton } from "@/components/desktop/DesktopDetailsButton";
import { DesktopDownloadButtons } from "@/components/desktop/DesktopDownloadButtons";
import {
  type DesktopReleaseProps,
  getDesktopReleaseProps,
} from "@/components/desktop/desktopRelease";
import { DesktopWindow } from "@/components/desktop/DesktopWindow";
import styles from "@/components/downloads/Downloads.module.css";
import { LandingHeader } from "@/components/general/header/LandingHeader";
import { OpenGraph } from "@/components/general/OpenGraph";
import { GAMENODE_ANDROID_URL } from "@/components/general/shell/navbar/dockItems";
import { LandingFooter } from "@/components/landing/LandingFooter";

/** Every place where GameNode runs: Android, the web, Windows and Linux. */
const DownloadsPage = ({ release }: DesktopReleaseProps) => {
  const { t } = useTranslation();

  return (
    <ThemeScope className={styles.page}>
      <OpenGraph
        title={t("downloads.meta.title")}
        description={t("downloads.meta.description")}
      />
      <LandingHeader />
      <main className={styles.shell}>
        <h1 className={styles.title}>{t("downloads.title")}</h1>
        <p className={styles.lede}>{t("downloads.description")}</p>
        <div className={styles.apps}>
          <section className={styles.app} aria-labelledby="downloads-android">
            <div className={styles.copy}>
              <h2 id="downloads-android" className={styles.appTitle}>
                {t("downloads.android.title")}
              </h2>
              <p className={styles.appText}>
                {t("downloads.android.description")}
              </p>
              <Button
                component="a"
                href={GAMENODE_ANDROID_URL}
                target="_blank"
                rel="noreferrer noopener"
                size="md"
                radius={8}
                leftSection={<IconBrandGooglePlay size={20} aria-hidden />}
              >
                {t("downloads.android.cta")}
              </Button>
              <p className={styles.note}>{t("downloads.android.ios")}</p>
            </div>
            <div className={styles.phones}>
              <img
                src="/img/about/app-phones.png"
                width={695}
                height={366}
                alt={t("downloads.android.alt")}
              />
            </div>
          </section>
          <section className={styles.app} aria-labelledby="downloads-web">
            <div className={styles.copy}>
              <h2 id="downloads-web" className={styles.appTitle}>
                {t("downloads.web.title")}
              </h2>
              <p className={styles.appText}>{t("downloads.web.description")}</p>
              <Button
                component={Link}
                href="/home"
                prefetch={false}
                variant="default"
                size="md"
                radius={8}
              >
                {t("downloads.web.cta")}
              </Button>
            </div>
            <div className={styles.browser}>
              <img
                src="/img/downloads/web.webp"
                width={1440}
                height={900}
                alt={t("downloads.web.alt")}
              />
            </div>
          </section>
          <section
            className={`${styles.app} ${styles.desktop}`}
            aria-labelledby="downloads-desktop"
          >
            <div className={styles.copy}>
              <h2 id="downloads-desktop" className={styles.appTitle}>
                {t("downloads.desktop.title")}
              </h2>
              <p className={styles.appText}>
                {t("downloads.desktop.description")}
              </p>
              <div className={styles.actions}>
                <DesktopDownloadButtons release={release} />
                <DesktopDetailsButton size="md" variant="default" />
              </div>
            </div>
            <div className={styles.window}>
              <DesktopWindow
                alt={t("desktop.hero.imageAlt")}
                sizes="(max-width: 62em) 100vw, 960px"
              />
            </div>
          </section>
        </div>
      </main>
      <LandingFooter />
    </ThemeScope>
  );
};

export const getStaticProps = getDesktopReleaseProps;

export default DownloadsPage;
