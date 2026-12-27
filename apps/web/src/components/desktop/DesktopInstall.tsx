import { Button } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { IconBrandDiscord, IconBrandGithub } from "@tabler/icons-react";
import styles from "./Desktop.module.css";
import { DISCORD_URL } from "./desktopAssets";
import { DesktopDownloadButton } from "./DesktopDownloadButtons";
import {
  DESKTOP_RELEASE_URL,
  type DesktopReleaseProps,
} from "./desktopRelease";

const SYSTEMS = [
  {
    id: "windows",
    title: "desktop.install.windows.title",
    steps: [
      "desktop.install.windows.run",
      "desktop.install.windows.smartScreen",
      "desktop.install.windows.msi",
    ],
  },
  {
    id: "linux",
    title: "desktop.install.linux.title",
    steps: [
      "desktop.install.linux.run",
      "desktop.install.linux.requirements",
      "desktop.install.linux.proton",
    ],
  },
] as const;

/** Downloads, with what each system asks for before the first start. */
export const DesktopInstall = ({ release }: DesktopReleaseProps) => {
  const { t } = useTranslation();

  return (
    <section className={styles.closing} aria-labelledby="desktop-install">
      <div className={styles.shell}>
        <h2 id="desktop-install" className={styles.closingTitle}>
          {t("desktop.install.title")}
        </h2>
        <p className={styles.lede}>{t("desktop.install.description")}</p>
        <div className={styles.ledger}>
          {SYSTEMS.map(({ id, title, steps }) => (
            <div key={id}>
              <h3 className={styles.ledgerTitle}>{t(title)}</h3>
              <ul>
                {steps.map((step) => (
                  <li key={step}>{t(step)}</li>
                ))}
              </ul>
              <div className={styles.actions}>
                <DesktopDownloadButton system={id} release={release} />
              </div>
            </div>
          ))}
        </div>
        <div className={styles.installLinks}>
          <Button
            component="a"
            href={DESKTOP_RELEASE_URL}
            target="_blank"
            rel="noreferrer noopener"
            variant="default"
            size="md"
            radius={8}
            leftSection={<IconBrandGithub size={20} aria-hidden />}
          >
            {t("desktop.actions.releases")}
          </Button>
          <Button
            component="a"
            href={DISCORD_URL}
            target="_blank"
            rel="noreferrer noopener"
            variant="default"
            size="md"
            radius={8}
            leftSection={<IconBrandDiscord size={20} aria-hidden />}
          >
            {t("desktop.actions.discord")}
          </Button>
        </div>
      </div>
    </section>
  );
};
