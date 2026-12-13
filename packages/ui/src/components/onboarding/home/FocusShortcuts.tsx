import { useTranslation } from "@repo/locales";
import { OnboardingFocusMode } from "@repo/wrapper/server";
import { IconDice5, IconNotebook, IconPuzzle } from "@tabler/icons-react";
import type { ComponentType } from "react";
import { Link } from "#@/util";
import classes from "./FocusShortcuts.module.css";

const MODE_ICONS: Record<string, ComponentType<{ size?: number }>> = {
  [OnboardingFocusMode.TRACK]: IconNotebook,
  [OnboardingFocusMode.BACKLOG]: IconDice5,
  [OnboardingFocusMode.COMMUNITY]: IconPuzzle,
};

interface Props {
  /** Modes chosen in the flow, in the order the server returns them. */
  modes: OnboardingFocusMode[];
  /** Existing route of each mode's feature; modes without one are skipped. */
  hrefs: Partial<Record<OnboardingFocusMode, string>>;
}

/**
 * One-tap entries into the features the viewer picked as their focus during
 * onboarding. Only rendered when there is at least one real destination.
 */
export function FocusShortcuts({ modes, hrefs }: Props) {
  const { t } = useTranslation();
  const shortcuts = modes.flatMap((mode) => {
    const href = hrefs[mode];
    const Icon = MODE_ICONS[mode];
    return href && Icon ? [{ mode, href, Icon }] : [];
  });

  if (shortcuts.length === 0) return null;

  return (
    <nav
      className={classes.section}
      aria-label={t("onboarding.home.shortcuts.title")}
    >
      <h2 className={classes.title}>{t("onboarding.home.shortcuts.title")}</h2>
      <div className={classes.row}>
        {shortcuts.map(({ mode, href, Icon }) => (
          <Link key={mode} href={href} className={classes.shortcut}>
            <Icon size={18} aria-hidden />
            {t(`onboarding.home.shortcuts.${mode}` as never)}
          </Link>
        ))}
      </div>
    </nav>
  );
}
