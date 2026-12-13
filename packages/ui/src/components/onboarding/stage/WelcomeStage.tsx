import { useTranslation } from "@repo/locales";
import { IconBooks } from "@tabler/icons-react";
import { WelcomeMural } from "../welcome/WelcomeMural";
import classes from "../welcome/WelcomeMural.module.css";

/**
 * Living stage of the welcome screen: the real popular games loop as a
 * frameless mural that fades into the page, with the quieter teaser card of
 * the flow floating over its bottom. No counters: there is nothing real to
 * count yet.
 */
export function WelcomeStage() {
  const { t } = useTranslation();

  return (
    <div className={classes.muralWrap}>
      <WelcomeMural />

      <div className={classes.teaser}>
        <span className={classes.teaserMark} aria-hidden="true">
          <IconBooks size={20} />
        </span>
        <div className={classes.teaserText}>
          <span className={classes.teaserTitle}>
            {t("onboarding.welcome.teaserTitle")}
          </span>
          <span className={classes.teaserBody}>
            {t("onboarding.welcome.teaserText")}
          </span>
        </div>
        <span className={classes.teaserBadge}>
          <span className={classes.teaserLiveDot} aria-hidden="true" />
          {t("onboarding.welcome.teaserLive")}
        </span>
      </div>
    </div>
  );
}
