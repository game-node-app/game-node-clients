import { Box } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { DesktopDetailsButton } from "@/components/desktop/DesktopDetailsButton";
import { DesktopWindow } from "@/components/desktop/DesktopWindow";
import styles from "./AboutDesktopApp.module.css";
import { ABOUT_SECTION_IDS } from "./aboutMockData";
import { AboutSectionHeader } from "./common/AboutSectionHeader";

/** Desktop app section, right before the mobile one: the PC comes next. */
const AboutDesktopAppSection = () => {
  const { t } = useTranslation();
  const titleId = "about-desktop-app-title";

  return (
    <Box
      component="section"
      id={ABOUT_SECTION_IDS.desktopApp}
      className={styles.section}
      aria-labelledby={titleId}
    >
      <div className={styles.copy}>
        <AboutSectionHeader
          eyebrow={t("desktop.about.eyebrow")}
          title={t("desktop.about.title")}
          description={t("desktop.about.description")}
          titleId={titleId}
        />
        <DesktopDetailsButton mt={32} />
      </div>
      <div className={styles.visual}>
        <DesktopWindow
          alt={t("desktop.hero.imageAlt")}
          sizes="(max-width: 62em) 100vw, 720px"
        />
      </div>
    </Box>
  );
};

export { AboutDesktopAppSection };
