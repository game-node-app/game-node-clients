import { Stack } from "@mantine/core";
import {
  OnboardingStatus,
  type OnboardingFocusMode,
} from "@repo/wrapper/server";
import { useSyncExternalStore } from "react";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { useLibrarySummary } from "#@/components/library/hooks/useLibrarySummary";
import { useOnboardingState } from "#@/components/onboarding/hooks/useOnboardingState";
import { cn } from "#@/util";
import { FocusShortcuts } from "./FocusShortcuts";
import { OnboardingResumeCard } from "./OnboardingResumeCard";
import {
  dismissResumeCard,
  isResumeCardDismissed,
  subscribeToResumeCardDismissal,
} from "./resumeCardDismissal";

interface Props {
  /**
   * Existing route of each focus mode's feature, set by the app: the journal
   * entry point, the "what to play next" picker and the Daily.
   */
  focusHrefs: Partial<Record<OnboardingFocusMode, string>>;
  /**
   * Renders only one of the two blocks, for a home that shows them in
   * different places (web keeps the shortcuts below its full-bleed hero).
   */
  part?: "resume" | "shortcuts";
  className?: string;
}

/** Statuses the flow can still be resumed from. */
const RESUMABLE = [
  OnboardingStatus.NOT_STARTED,
  OnboardingStatus.IN_PROGRESS,
  OnboardingStatus.SKIPPED,
];

/**
 * Top of Home: the invitation back into the onboarding flow while it is not
 * finished, and one shortcut per focus mode the viewer chose. Completed legacy
 * users have no focus modes and nothing to resume, so they see nothing at all.
 */
export function OnboardingHomeHeader({ focusHrefs, part, className }: Props) {
  const userId = useUserId();
  const onboarding = useOnboardingState();
  const status = onboarding.data?.status;
  const dismissed = useSyncExternalStore(
    subscribeToResumeCardDismissal,
    () => (userId ? isResumeCardDismissed(userId) : true),
    () => true,
  );

  // Only a skipped flow needs to know whether the viewer already has a shelf.
  const library = useLibrarySummary({
    ownerId: userId,
    enabled: !!userId && status === OnboardingStatus.SKIPPED,
  });

  if (!userId || onboarding.isLoading || onboarding.isError) return null;
  if (!status) return null;

  const canResume = RESUMABLE.includes(status);
  // While the shelf check is in flight, wait instead of showing the card and
  // pushing the page down a moment later. A failed check shows no card (its
  // emptiness cannot be claimed), but keeps the shortcuts.
  if (canResume && status === OnboardingStatus.SKIPPED && library.isLoading) {
    return null;
  }

  const libraryEmpty =
    status !== OnboardingStatus.SKIPPED ||
    (library.isSuccess && (library.data?.total ?? 0) === 0);
  const showResume =
    part !== "shortcuts" && canResume && libraryEmpty && !dismissed;
  const focusModes =
    part === "resume" ? [] : (onboarding.data?.focusModes ?? []);

  if (!showResume && focusModes.length === 0) return null;

  return (
    <Stack gap={"md"} className={cn("w-full", className)}>
      {showResume && (
        <OnboardingResumeCard onDismiss={() => dismissResumeCard(userId)} />
      )}
      <FocusShortcuts modes={focusModes} hrefs={focusHrefs} />
    </Stack>
  );
}
