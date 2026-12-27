import { useTranslation } from "@repo/locales";
import { ThemeScope } from "@repo/ui";
import styles from "@/components/desktop/Desktop.module.css";
import { DesktopBeyond } from "@/components/desktop/DesktopBeyond";
import { DesktopExtras } from "@/components/desktop/DesktopExtras";
import { DesktopHero } from "@/components/desktop/DesktopHero";
import { DesktopInstall } from "@/components/desktop/DesktopInstall";
import { DesktopMonth } from "@/components/desktop/DesktopMonth";
import { DesktopNight } from "@/components/desktop/DesktopNight";
import { DesktopPrivacy } from "@/components/desktop/DesktopPrivacy";
import { DesktopStores } from "@/components/desktop/DesktopStores";
import {
  type DesktopReleaseProps,
  getDesktopReleaseProps,
} from "@/components/desktop/desktopRelease";
import { DesktopSystems } from "@/components/desktop/DesktopSystems";
import { OpenGraph } from "@/components/general/OpenGraph";
import { LandingFooter } from "@/components/landing/LandingFooter";

/** Public page of GameNode Desktop, with its downloads. */
const DesktopPage = ({ release }: DesktopReleaseProps) => {
  const { t } = useTranslation();

  return (
    <ThemeScope className={styles.page}>
      <OpenGraph
        title={t("desktop.meta.title")}
        description={t("desktop.meta.description")}
        imageUrl="/img/desktop/og-launch.jpg"
        imageAlt={t("desktop.hero.imageAlt")}
        wideImage
      />
      <main>
        <DesktopHero release={release} />
        <DesktopStores />
        <DesktopBeyond />
        <DesktopNight />
        <DesktopMonth />
        <DesktopExtras />
        <DesktopSystems />
        <DesktopPrivacy />
        <DesktopInstall release={release} />
      </main>
      <LandingFooter />
    </ThemeScope>
  );
};

export const getStaticProps = getDesktopReleaseProps;

export default DesktopPage;
