import { useSyncExternalStore } from "react";
import { useTranslation } from "@repo/locales";
import {
  IconChevronRight,
  IconDownload,
  IconTrophy,
  IconUser,
} from "@tabler/icons-react";
import { useAchievementProgress } from "#@/components/achievement/hooks/useAchievementProgress";
import { useAchievementsV2 } from "#@/components/achievement/hooks/useAchievementsV2";
import { getAchievementText } from "#@/components/achievement/util/achievementDefinitionText";
import { getFeatMetricUnitKey } from "#@/components/achievement/util/feats";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { useOwnUserConnections } from "#@/components/connections/hooks/useOwnUserConnections";
import { useOnboardingState } from "#@/components/onboarding/hooks/useOnboardingState";
import {
  isResumeCardDismissed,
  subscribeToResumeCardDismissal,
} from "#@/components/onboarding/home/resumeCardDismissal";
import { cn, Link, useRouter } from "#@/util";
import {
  getHomeV5UnprocessedGamesCount,
  isHomeV5OnboardingResumable,
  pickHomeV5NearAchievement,
  resolveHomeV5Shortcut,
  type HomeV5ShortcutIcon,
  type HomeV5ShortcutOnboardingStep,
} from "./shortcutModel";

export type HomeV5ContextualShortcutLayout = "web" | "mobile";

export interface HomeV5ContextualShortcutProps {
  layout: HomeV5ContextualShortcutLayout;
}

const ONBOARDING_STEP_KEYS = {
  welcome: {
    title: "home.v5.shortcut.onboarding.welcome.title",
    subtitle: "home.v5.shortcut.onboarding.welcome.subtitle",
  },
  identity: {
    title: "home.v5.shortcut.onboarding.identity.title",
    subtitle: "home.v5.shortcut.onboarding.identity.subtitle",
  },
  stores: {
    title: "home.v5.shortcut.onboarding.stores.title",
    subtitle: "home.v5.shortcut.onboarding.stores.subtitle",
  },
  games: {
    title: "home.v5.shortcut.onboarding.games.title",
    subtitle: "home.v5.shortcut.onboarding.games.subtitle",
  },
  preferences: {
    title: "home.v5.shortcut.onboarding.preferences.title",
    subtitle: "home.v5.shortcut.onboarding.preferences.subtitle",
  },
  done: {
    title: "home.v5.shortcut.onboarding.done.title",
    subtitle: "home.v5.shortcut.onboarding.done.subtitle",
  },
} as const satisfies Record<
  HomeV5ShortcutOnboardingStep,
  { title: string; subtitle: string }
>;

const widthClassFor = (layout: HomeV5ContextualShortcutLayout) =>
  layout === "web" ? "w-[336px] max-w-full" : "w-full";

const ICONS: Record<HomeV5ShortcutIcon, typeof IconTrophy> = {
  trophy: IconTrophy,
  user: IconUser,
  download: IconDownload,
};

interface ShortcutCardProps {
  layout: HomeV5ContextualShortcutLayout;
  kind: "onboarding" | "import" | "achievement";
  icon: HomeV5ShortcutIcon;
  title: string;
  subtitle: string;
  href?: string;
  onClick?: () => void;
}

function ShortcutCardContent({ icon, title, subtitle }: ShortcutCardProps) {
  const Icon = ICONS[icon];

  return (
    <>
      <span
        aria-hidden="true"
        className="flex size-[34px] shrink-0 items-center justify-center rounded-lg bg-panel-raised text-foreground"
      >
        <Icon size={17} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col items-start gap-[3px] leading-[1.45]">
        <span className="max-w-full truncate text-[13px] font-semibold text-foreground">
          {title}
        </span>
        <span className="max-w-full truncate text-[12px] font-normal text-subtle">
          {subtitle}
        </span>
      </span>
      <IconChevronRight
        size={16}
        aria-hidden="true"
        className="shrink-0 text-subtle"
      />
    </>
  );
}

function ShortcutCard(props: ShortcutCardProps) {
  const className = cn(
    "flex min-h-[68px] w-full items-center gap-3 rounded-xl border border-solid border-line bg-paper-1 p-[14px] no-underline transition-colors hover:bg-paper-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
    widthClassFor(props.layout),
  );

  if (props.onClick) {
    return (
      <button
        type="button"
        onClick={props.onClick}
        data-slot="home-v5-contextual-shortcut"
        data-kind={props.kind}
        className={cn(className, "cursor-pointer text-left")}
      >
        <ShortcutCardContent {...props} />
      </button>
    );
  }

  return (
    <Link
      href={props.href ?? "/"}
      data-slot="home-v5-contextual-shortcut"
      data-kind={props.kind}
      className={className}
    >
      <ShortcutCardContent {...props} />
    </Link>
  );
}

function OnboardingShortcut({
  layout,
  step,
  onOpen,
}: {
  layout: HomeV5ContextualShortcutLayout;
  step: HomeV5ShortcutOnboardingStep;
  onOpen: () => void;
}) {
  const { t } = useTranslation();
  const keys = ONBOARDING_STEP_KEYS[step];

  return (
    <ShortcutCard
      layout={layout}
      kind="onboarding"
      icon="user"
      title={t(keys.title)}
      subtitle={t(keys.subtitle)}
      onClick={onOpen}
    />
  );
}

function ImportShortcut({
  layout,
  count,
}: {
  layout: HomeV5ContextualShortcutLayout;
  count: number;
}) {
  const { t } = useTranslation();

  return (
    <ShortcutCard
      layout={layout}
      kind="import"
      icon="download"
      title={t("home.v5.shortcut.import.title", { count })}
      subtitle={t("home.v5.shortcut.import.subtitle")}
      href="/importer"
    />
  );
}

function AchievementShortcut({
  layout,
  userId,
}: {
  layout: HomeV5ContextualShortcutLayout;
  userId: string;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage || i18n.language || "en";
  const progress = useAchievementProgress(userId);
  const catalog = useAchievementsV2(userId);

  if (progress.isLoading || catalog.isLoading) return null;
  if (progress.isError || catalog.isError || !progress.data || !catalog.data) {
    return null;
  }

  const achievementsById = new Map(
    catalog.data.map((achievement) => [achievement.id, achievement]),
  );
  const nearProgress = pickHomeV5NearAchievement(
    progress.data,
    (achievementId) => {
      const achievement = achievementsById.get(achievementId);
      if (!achievement) return false;
      const text = getAchievementText(achievement, t);
      return Boolean(text.name && text.name.trim().length > 0);
    },
  );
  if (!nearProgress || nearProgress.nextThreshold == null) return null;

  const achievement = achievementsById.get(nearProgress.achievementId);
  const name = achievement
    ? getAchievementText(achievement, t).name?.trim()
    : null;
  if (!name) return null;

  const model = resolveHomeV5Shortcut({
    userId,
    nearAchievement: {
      achievementId: nearProgress.achievementId,
      name,
      value: nearProgress.value,
      nextThreshold: nearProgress.nextThreshold,
      metric: achievement?.metric ?? null,
    },
  });
  if (!model || model.kind !== "achievement") return null;

  const formatNumber = (value: number) =>
    new Intl.NumberFormat(locale).format(value);
  const unitKey = getFeatMetricUnitKey(model.metric);
  const translate = t as unknown as (
    key: string,
    options?: Record<string, unknown>,
  ) => string;
  const subtitle = unitKey
    ? t("home.v5.shortcut.achievement.subtitle", {
        value: formatNumber(model.value),
        next: formatNumber(model.nextThreshold),
        unit: translate(unitKey, { count: model.value }),
      })
    : t("home.v5.shortcut.achievement.subtitleNoUnit", {
        value: formatNumber(model.value),
        next: formatNumber(model.nextThreshold),
      });

  return (
    <ShortcutCard
      layout={layout}
      kind="achievement"
      icon="trophy"
      title={t("home.v5.shortcut.achievement.title", { name: model.name })}
      subtitle={subtitle}
      href={model.href}
    />
  );
}

function SignedInShortcut({
  layout,
  userId,
}: HomeV5ContextualShortcutProps & { userId: string }) {
  const router = useRouter();
  const onboarding = useOnboardingState();
  const dismissed = useSyncExternalStore(
    subscribeToResumeCardDismissal,
    () => isResumeCardDismissed(userId),
    () => true,
  );
  const connections = useOwnUserConnections({ enabled: true });

  if (onboarding.isLoading) return null;

  const status = onboarding.data?.status;
  if (isHomeV5OnboardingResumable(status) && !dismissed) {
    const step = onboarding.data?.step;
    const model = resolveHomeV5Shortcut({
      userId,
      onboarding: status && step ? { status, step } : null,
      resumeCardDismissed: dismissed,
    });

    if (model?.kind === "onboarding") {
      return (
        <OnboardingShortcut
          layout={layout}
          step={model.step}
          onOpen={() => void router.push(model.href, { absolute: true })}
        />
      );
    }
  }

  if (connections.isLoading) return null;

  const unprocessedGames = getHomeV5UnprocessedGamesCount(connections.data);
  const model = resolveHomeV5Shortcut({ userId, unprocessedGames });

  if (model?.kind === "import") {
    return <ImportShortcut layout={layout} count={model.count} />;
  }

  return <AchievementShortcut layout={layout} userId={userId} />;
}

/**
 * "Home / Contextual Shortcut" of Home V5: one card at a time. A signed-in
 * user with an unfinished onboarding (and whose resume invitation was not
 * dismissed) gets the onboarding step card instead of `OnboardingResumeCard`;
 * otherwise the highest-priority shortcut is a connection with games waiting
 * to import, then an achievement at 90%+ of its next tier. Renders null when
 * nothing applies (visitors included).
 */
export function HomeV5ContextualShortcut({
  layout,
}: HomeV5ContextualShortcutProps) {
  const userId = useUserId();

  if (!userId) return null;

  return <SignedInShortcut layout={layout} userId={userId} />;
}
