import { ActionIcon, Button } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { IconBooks, IconX } from "@tabler/icons-react";
import { useId } from "react";
import { useRouter } from "#@/util/link";
import classes from "./OnboardingResumeCard.module.css";

interface Props {
  onDismiss: () => void;
}

/**
 * Invitation back into the onboarding flow, shown at the top of Home while the
 * viewer has not finished it. One primary action (`/wizard/init`) plus a
 * dismiss the caller remembers per user.
 */
export function OnboardingResumeCard({ onDismiss }: Props) {
  const { t } = useTranslation();
  const router = useRouter();
  const titleId = useId();

  return (
    <section className={classes.card} aria-labelledby={titleId}>
      <span className={classes.icon} aria-hidden="true">
        <IconBooks size={22} />
      </span>
      <div className={classes.copy}>
        <h2 id={titleId} className={classes.title}>
          {t("onboarding.home.resumeTitle")}
        </h2>
        <p className={classes.description}>{t("onboarding.home.resumeText")}</p>
      </div>
      <div className={classes.actions}>
        <Button
          /* The flow is a full-screen route, not a page of the current tab. */
          onClick={() => void router.push("/wizard/init", { absolute: true })}
          color={"brand"}
          radius={"xl"}
          size={"sm"}
        >
          {t("onboarding.home.resumeCta")}
        </Button>
        <ActionIcon
          variant={"subtle"}
          radius={"xl"}
          aria-label={t("onboarding.home.resumeDismissLabel")}
          onClick={onDismiss}
        >
          <IconX size={18} />
        </ActionIcon>
      </div>
    </section>
  );
}
