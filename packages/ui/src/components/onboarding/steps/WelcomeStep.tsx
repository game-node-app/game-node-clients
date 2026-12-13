import { Button, Text, Title } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import {
  IconArrowRight,
  IconClock,
  IconCurrencyDollarOff,
  IconLock,
} from "@tabler/icons-react";
import { cn } from "#@/util";
import { useOnboarding } from "../context/OnboardingProvider";
import { StickyActionBar } from "../primitives/StickyActionBar";
import { WelcomeMural } from "../welcome/WelcomeMural";
import { WelcomePlatforms } from "../welcome/WelcomePlatforms";
import classes from "./WelcomeStep.module.css";

/**
 * Entry screen. The primary action either starts the flow (signed in) or sends
 * the visitor to sign in and come back here (signed out); the secondary one
 * leaves for Home without marking anything. The copy renders immediately; only
 * the mural waits for its real covers.
 */
export function WelcomeStep() {
  const { t } = useTranslation();
  const { next, skip, isCompact } = useOnboarding();

  const facts = [
    {
      key: "time",
      icon: <IconClock size={15} aria-hidden="true" />,
      label: t("onboarding.welcome.factTime"),
    },
    {
      key: "free",
      icon: <IconCurrencyDollarOff size={15} aria-hidden="true" />,
      label: t("onboarding.welcome.factFree"),
    },
    {
      key: "privacy",
      icon: <IconLock size={15} aria-hidden="true" />,
      label: t("onboarding.welcome.factPrivacy"),
    },
  ];

  const primary = (
    <Button
      color="brand"
      radius="md"
      size="md"
      className={classes.primary}
      h={isCompact ? 48 : 44}
      rightSection={<IconArrowRight size={16} aria-hidden="true" />}
      onClick={next}
    >
      {t("onboarding.welcome.primaryCta")}
    </Button>
  );

  const secondary = (
    <Button
      variant="default"
      radius="md"
      size="md"
      className={classes.secondary}
      h={isCompact ? 44 : 44}
      onClick={skip}
    >
      {t("onboarding.welcome.secondaryCta")}
    </Button>
  );

  if (isCompact) {
    return (
      <div className={cn(classes.step, classes.compactStep)}>
        <WelcomeMural compact />

        <div className={classes.copy}>
          <Title order={1} className={cn(classes.title, classes.titleCompact)}>
            {t("onboarding.welcome.title")}
          </Title>
          <Text
            component="p"
            className={cn(classes.description, classes.descriptionCompact)}
          >
            {t("onboarding.welcome.descriptionCompact")}
          </Text>
          <WelcomePlatforms compact />
        </div>

        <StickyActionBar className={classes.bar}>
          {primary}
          {secondary}
        </StickyActionBar>
      </div>
    );
  }

  return (
    <div className={cn(classes.step, classes.wideStep)}>
      <header className={classes.copy}>
        <Title order={1} className={classes.title}>
          {t("onboarding.welcome.title")}
        </Title>
        <Text component="p" className={classes.description}>
          {t("onboarding.welcome.description")}
        </Text>

        <ul className={classes.facts}>
          {facts.map((fact) => (
            <li key={fact.key} className={classes.fact}>
              {fact.icon}
              <span>{fact.label}</span>
            </li>
          ))}
        </ul>

        <div className={classes.ctas}>
          {primary}
          {secondary}
        </div>

        <WelcomePlatforms className={classes.platforms} />
      </header>
    </div>
  );
}
