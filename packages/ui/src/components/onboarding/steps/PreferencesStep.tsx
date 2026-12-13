import { useState } from "react";
import { Button } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { IconDice5, IconNotebook, IconPuzzle } from "@tabler/icons-react";
import type { ComponentType } from "react";
import { useOnboarding } from "../context/OnboardingProvider";
import { ONBOARDING_FOCUS_MODES } from "../constants";
import { ModeCard } from "../primitives/ModeCard";
import type { OnboardingFocusMode } from "../types";
import { PreferencesPlatformPicker } from "../preferences/PreferencesPlatformPicker";
import { PreferencesVisibilityPicker } from "../preferences/PreferencesVisibilityPicker";
import { StepScaffold } from "../steps/StepScaffold";
import classes from "../preferences/preferences.module.css";

const MODE_ICONS: Record<
  OnboardingFocusMode,
  ComponentType<{ size?: number; stroke?: number }>
> = {
  track: IconNotebook,
  backlog: IconDice5,
  community: IconPuzzle,
};

/**
 * Last counted step: the player modes that shape Home, the platforms they play
 * on and who may see the shelf. Its action closes the flow; a failed finish
 * stays on the step with an inline retry instead of a dead end.
 */
export function PreferencesStep() {
  const { t } = useTranslation();
  const {
    back,
    finish,
    isFinishing,
    step,
    completion,
    focusModes,
    toggleFocusMode,
  } = useOnboarding();
  const [finishAttempted, setFinishAttempted] = useState(false);

  // `finish()` resolves even when a request failed, so the error is the state
  // it leaves behind: no completion and the same step.
  const finishFailed =
    finishAttempted && !isFinishing && !completion && step === "preferences";

  const handleFinish = () => {
    setFinishAttempted(true);
    void finish();
  };

  return (
    <StepScaffold
      title={t("onboarding.preferences.title")}
      description={t("onboarding.preferences.description")}
      primaryLabel={t("onboarding.preferences.finishCta")}
      onPrimary={handleFinish}
      secondaryLabel={t("onboarding.common.back")}
      onSecondary={back}
      busy={isFinishing}
    >
      <div className={classes.stepBody}>
        <section className={classes.section} aria-labelledby="onboarding-modes">
          <h2 className={classes.sectionTitle} id="onboarding-modes">
            {t("onboarding.preferences.modesTitle")}
          </h2>
          <div
            className={classes.modes}
            role="group"
            aria-labelledby="onboarding-modes"
          >
            {ONBOARDING_FOCUS_MODES.map((mode) => {
              const Icon = MODE_ICONS[mode];
              return (
                <ModeCard
                  key={mode}
                  icon={<Icon size={18} stroke={1.8} aria-hidden />}
                  title={t(
                    `onboarding.preferences.modes.${mode}.title` as never,
                  )}
                  description={t(
                    `onboarding.preferences.modes.${mode}.description` as never,
                  )}
                  checked={focusModes.includes(mode)}
                  onChange={() => toggleFocusMode(mode)}
                />
              );
            })}
          </div>
        </section>

        <PreferencesPlatformPicker />
        <PreferencesVisibilityPicker />

        {finishFailed ? (
          <div className={classes.error} role="alert">
            <span className={classes.errorText}>
              {t("onboarding.errors.saveFailed")}
            </span>
            <Button
              variant="default"
              size="sm"
              radius="md"
              className={classes.retry}
              onClick={handleFinish}
            >
              {t("onboarding.errors.retry")}
            </Button>
          </div>
        ) : null}
      </div>
    </StepScaffold>
  );
}
