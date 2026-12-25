import { useTranslation } from "@repo/locales";
import { ThemeScope } from "@repo/ui";
import styles from "@/components/desktop/Desktop.module.css";
import { DesktopClosing } from "@/components/desktop/DesktopClosing";
import { DesktopExtras } from "@/components/desktop/DesktopExtras";
import { DesktopHero } from "@/components/desktop/DesktopHero";
import { DesktopMonth } from "@/components/desktop/DesktopMonth";
import { DesktopNight } from "@/components/desktop/DesktopNight";
import { DesktopPrivacy } from "@/components/desktop/DesktopPrivacy";
import { DesktopStores } from "@/components/desktop/DesktopStores";
import { OpenGraph } from "@/components/general/OpenGraph";
import { LandingFooter } from "@/components/landing/LandingFooter";

/** Public announcement of GameNode Desktop, which has no release yet. */
const DesktopPage = () => {
  const { t } = useTranslation();

  return (
    <ThemeScope className={styles.page}>
      <OpenGraph
        title={t("desktop.meta.title")}
        description={t("desktop.meta.description")}
        imageUrl="/img/desktop/og.jpg"
        imageAlt={t("desktop.hero.imageAlt")}
        wideImage
      />
      <main>
        <DesktopHero />
        <DesktopStores />
        <DesktopNight />
        <DesktopMonth />
        <DesktopExtras />
        <DesktopPrivacy />
        <DesktopClosing />
      </main>
      <LandingFooter />
    </ThemeScope>
  );
};

export default DesktopPage;
