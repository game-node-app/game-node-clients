import {
  type ComponentType,
  useEffect,
  useRef,
  useSyncExternalStore,
} from "react";
import { Button, Loader, Text } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { authClient } from "#@/components/auth/authClient";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { GameNodeLogo } from "#@/components/general/GameNodeLogo";
import { cn } from "#@/util";
import { useRouter } from "#@/util/link";
import { PROJECT_CONTEXT } from "#@/util/projectContext";
import {
  OnboardingProvider,
  useOnboarding,
} from "./context/OnboardingProvider";
import { isCountedOnboardingStep } from "./context/onboardingDraft";
import { ONBOARDING_FAVORITE_LIMIT } from "./constants";
import { useOnboardingState } from "./hooks/useOnboardingState";
import { MiniPassport } from "./primitives/MiniPassport";
import { OnboardingBackdrop } from "./primitives/OnboardingBackdrop";
import { PassportAvatar } from "./primitives/PassportAvatar";
import { OnboardingTopBar } from "./primitives/OnboardingTopBar";
import { GamesStage } from "./stage/GamesStage";
import { IdentityStage } from "./stage/IdentityStage";
import { PreferencesStage } from "./stage/PreferencesStage";
import { StoresStage } from "./stage/StoresStage";
import { WelcomeStage } from "./stage/WelcomeStage";
import { DoneStep } from "./steps/DoneStep";
import { GamesStep } from "./steps/GamesStep";
import { IdentityStep } from "./steps/IdentityStep";
import { PreferencesStep } from "./steps/PreferencesStep";
import { StoresStep } from "./steps/StoresStep";
import { WelcomeStep } from "./steps/WelcomeStep";
import type { OnboardingStep } from "./types";
import { LocalePill } from "./welcome/LocalePill";
import classes from "./OnboardingView.module.css";

/** `false` on the server and while hydrating, `true` afterwards. */
const subscribeNoop = () => () => {};
function useHydrated() {
  return useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );
}

const STEP_COMPONENTS: Record<OnboardingStep, ComponentType> = {
  welcome: WelcomeStep,
  identity: IdentityStep,
  stores: StoresStep,
  games: GamesStep,
  preferences: PreferencesStep,
  done: DoneStep,
};

const STAGE_COMPONENTS: Partial<Record<OnboardingStep, ComponentType>> = {
  welcome: WelcomeStage,
  identity: IdentityStage,
  stores: StoresStage,
  games: GamesStage,
  preferences: PreferencesStage,
};

export interface OnboardingViewProps {
  className?: string;
}

/**
 * The whole "Living Shelf" flow: provider, atmospheric backdrop, top bar and
 * the layout shell. Apps render only this component at `/wizard/init`.
 *
 * Wide (>= md): form column left, living stage right. Compact: one column with
 * a sticky mini-passport; every step renders its own sticky CTA bar.
 */
export function OnboardingView({ className }: OnboardingViewProps) {
  return (
    <OnboardingProvider>
      <OnboardingShell className={className} />
    </OnboardingProvider>
  );
}

function OnboardingShell({ className }: OnboardingViewProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const userId = useUserId();
  const { isPending: sessionPending } = authClient.useSession();
  const onboardingState = useOnboardingState();
  const {
    step,
    isCompact,
    stepNumber,
    stepTotal,
    skip,
    heroImageUrl,
    covers,
    profilePreview,
    picks,
  } = useOnboarding();
  const hydrated = useHydrated();
  const requestedStep = router.query.get("step");
  const shellRef = useRef<HTMLDivElement>(null);
  const stepRef = useRef<HTMLDivElement>(null);

  // The step is not known until the session and (without `?step=`) the saved
  // state answer, so the shell shows its loading state instead of a wrong step.
  const isResolving =
    !hydrated ||
    sessionPending ||
    (!!userId && requestedStep == null && onboardingState.isPending);
  const hasError =
    !isResolving &&
    !!userId &&
    requestedStep == null &&
    onboardingState.isError;

  // Every step change starts at the top and moves focus to the new heading.
  useEffect(() => {
    shellRef.current?.scrollTo({ top: 0 });
    const container = stepRef.current;
    const heading = container?.querySelector<HTMLElement>("h1, h2");

    if (!heading) return;

    if (!heading.hasAttribute("tabindex")) {
      heading.setAttribute("tabindex", "-1");
    }
    heading.focus({ preventScroll: true });
  }, [step, isResolving, hasError]);

  // The native app has no per-route document head: keep its title localized.
  useEffect(() => {
    if (PROJECT_CONTEXT?.client !== "mobile") return;

    document.title = `${t("onboarding.common.pageTitle")} - GameNode`;
  }, [t]);

  const Step = STEP_COMPONENTS[step];
  const Stage = STAGE_COMPONENTS[step];
  const handle =
    profilePreview.username || t("onboarding.identity.usernamePlaceholder");
  // The games step turns the pinned passport into its progress readout, which
  // stays visible while the covers scroll.
  const remainingPicks = ONBOARDING_FAVORITE_LIMIT - picks.length;
  const passport =
    step === "games" && picks.length > 0
      ? {
          title: t("onboarding.games.markedCount", {
            count: picks.length,
            total: ONBOARDING_FAVORITE_LIMIT,
          }),
          subtitle:
            remainingPicks > 0
              ? t("onboarding.games.markedHintShort", { count: remainingPicks })
              : t("onboarding.games.markedComplete"),
        }
      : {
          title: `@${handle}`,
          subtitle: `${t("onboarding.common.usernamePrefix")}${handle}`,
        };
  const isDone = step === "done";
  const isWelcome = step === "welcome";
  // The locale switch lives in the top bar on web (the frames); the native app
  // switches language in Settings and keeps its compact bar to two actions.
  const showLocaleSwitch = PROJECT_CONTEXT?.client !== "mobile";
  const skipLabel = t(
    isWelcome
      ? isCompact
        ? "onboarding.common.skip"
        : "onboarding.common.skipToHome"
      : isCompact
        ? "onboarding.common.skip"
        : "onboarding.common.skipAll",
  );

  return (
    <div ref={shellRef} className={cn(classes.shell, className)}>
      <OnboardingBackdrop
        imageUrl={heroImageUrl}
        intensity={isCompact ? 0.45 : 0.42}
        className={cn(classes.backdrop, isCompact && classes.backdropCompact)}
      />

      <div
        className={cn(
          classes.topBarSlot,
          isCompact && classes.topBarSlotCompact,
        )}
      >
        {isDone ? (
          // Done has no skip: the flow is finished.
          <header
            className={cn(
              classes.brandBar,
              isCompact && classes.brandBarCompact,
            )}
          >
            <GameNodeLogo className={classes.logo} />
          </header>
        ) : (
          <OnboardingTopBar
            compact={isCompact}
            step={stepNumber ?? undefined}
            total={stepNumber != null ? stepTotal : undefined}
            skipLabel={skipLabel}
            rightSlot={showLocaleSwitch ? <LocalePill /> : undefined}
            onSkip={skip}
          />
        )}
      </div>

      <main className={classes.content}>
        {isResolving ? (
          <div className={classes.state} aria-busy="true">
            <Loader color="brand" />
            <span className={classes.srOnly}>
              {t("onboarding.common.loading")}
            </span>
          </div>
        ) : hasError ? (
          <div className={classes.state} role="alert">
            <Text className={classes.stateText}>
              {t("onboarding.errors.loadFailed")}
            </Text>
            <Button
              variant="default"
              size="md"
              radius="md"
              onClick={onboardingState.invalidate}
            >
              {t("onboarding.errors.retry")}
            </Button>
          </div>
        ) : isDone ? (
          <div
            key={step}
            ref={stepRef}
            className={cn(
              classes.doneColumn,
              isCompact && classes.doneColumnCompact,
              classes.stepTransition,
            )}
          >
            <Step />
          </div>
        ) : isCompact ? (
          <div className={classes.compactContent}>
            {isCountedOnboardingStep(step) ? (
              <div className={classes.passportSlot}>
                <MiniPassport
                  avatar={<PassportAvatar size={32} />}
                  title={passport.title}
                  subtitle={passport.subtitle}
                  covers={covers}
                />
              </div>
            ) : null}

            <div
              key={step}
              ref={stepRef}
              className={cn(classes.compactStep, classes.stepTransition)}
            >
              <Step />
            </div>
          </div>
        ) : (
          <div
            key={step}
            className={cn(classes.columns, isWelcome && classes.columnsWelcome)}
          >
            <div
              ref={stepRef}
              className={cn(
                classes.stepColumn,
                isWelcome && classes.stepColumnWelcome,
                classes.stepTransition,
              )}
            >
              <Step />
            </div>
            {Stage ? (
              <div className={classes.stageColumn}>
                <Stage />
              </div>
            ) : null}
          </div>
        )}
      </main>
    </div>
  );
}
