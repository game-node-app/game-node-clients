import { useTranslation } from "@repo/locales";
import { cn, getServerStoredIcon } from "#@/util";
import classes from "./WelcomePlatforms.module.css";

export interface WelcomePlatformsProps {
  /** Compact layout uses the short labels of the mobile frame. */
  compact?: boolean;
  className?: string;
}

interface PlatformEntry {
  icon: string;
  labelKey: PlatformLabelKey;
  shortLabelKey?: PlatformShortLabelKey;
}

type PlatformLabelKey =
  | "onboarding.welcome.platforms.steam"
  | "onboarding.welcome.platforms.playstation"
  | "onboarding.welcome.platforms.xbox"
  | "onboarding.welcome.platforms.epic"
  | "onboarding.welcome.platforms.gog"
  | "onboarding.welcome.platforms.nintendo"
  | "onboarding.welcome.platforms.amazonGames"
  | "onboarding.welcome.platforms.retroAchievements";

type PlatformShortLabelKey =
  | "onboarding.welcome.platformsShort.playstation"
  | "onboarding.welcome.platformsShort.epic"
  | "onboarding.welcome.platformsShort.amazonGames"
  | "onboarding.welcome.platformsShort.retroAchievements";

const PLATFORMS: PlatformEntry[] = [
  { icon: "steam", labelKey: "onboarding.welcome.platforms.steam" },
  {
    icon: "playstation",
    labelKey: "onboarding.welcome.platforms.playstation",
    shortLabelKey: "onboarding.welcome.platformsShort.playstation",
  },
  { icon: "xbox", labelKey: "onboarding.welcome.platforms.xbox" },
  {
    icon: "epicgames",
    labelKey: "onboarding.welcome.platforms.epic",
    shortLabelKey: "onboarding.welcome.platformsShort.epic",
  },
  { icon: "gog", labelKey: "onboarding.welcome.platforms.gog" },
  { icon: "nintendo", labelKey: "onboarding.welcome.platforms.nintendo" },
  {
    icon: "amazongames",
    labelKey: "onboarding.welcome.platforms.amazonGames",
    shortLabelKey: "onboarding.welcome.platformsShort.amazonGames",
  },
  {
    icon: "retroachievements",
    labelKey: "onboarding.welcome.platforms.retroAchievements",
    shortLabelKey: "onboarding.welcome.platformsShort.retroAchievements",
  },
];

/**
 * The stores the flow can sync, with their real icons. It is a capability
 * list, not a control: connecting happens in the stores step.
 */
export function WelcomePlatforms({
  compact = false,
  className,
}: WelcomePlatformsProps) {
  const { t } = useTranslation();

  return (
    <div className={cn(classes.wrap, className)}>
      {!compact ? (
        <p className={classes.title}>
          {t("onboarding.welcome.platformsTitle")}
        </p>
      ) : null}
      <ul className={classes.chips}>
        {PLATFORMS.map((platform) => (
          <li key={platform.icon} className={classes.chip}>
            <img
              alt=""
              className={classes.icon}
              src={getServerStoredIcon(platform.icon)}
              loading="lazy"
              decoding="async"
              draggable={false}
            />
            <span>
              {t(
                compact && platform.shortLabelKey
                  ? platform.shortLabelKey
                  : platform.labelKey,
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
