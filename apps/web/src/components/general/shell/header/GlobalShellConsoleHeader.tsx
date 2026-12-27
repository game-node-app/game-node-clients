import { CommandCenterContextProvider } from "@/components/general/shell/command-center/context/CommandCenterContext";
import { ConsoleAccountMenu } from "@/components/general/shell/header/ConsoleAccountMenu";
import GlobalShellHeaderNotifications from "@/components/general/shell/header/GlobalShellHeaderNotifications";
import { ConsoleWordmark } from "@/components/general/shell/header/ConsoleWordmark";
import { TopbarIconButton } from "@/components/general/shell/header/TopbarIconButton";
import { GlobalShellConsoleNav } from "@/components/general/shell/navbar/GlobalShellConsoleNav";
import { toggleSpotlight } from "@mantine/spotlight";
import { useWindowScroll } from "@mantine/hooks";
import { useTranslation } from "@repo/locales";
import { cn, NavSearchIcon, useUserId } from "@repo/ui";
import Link from "next/link";
import dynamic from "next/dynamic";
import styles from "./GlobalShellConsoleHeader.module.css";

/**
 * The command center (spotlight + its modals) is closed on first paint and
 * pulls Tiptap/ProseMirror and `@mantine/dates` along, so it is a client-only
 * chunk instead of part of the app entry. Unlike the default header it stays
 * mounted while signed out: console users reach it through the spotlight
 * shortcut, which has always worked without an account.
 */
const CommandCenter = dynamic(
  () =>
    import("@/components/general/shell/command-center/CommandCenter").then(
      (module) => module.CommandCenter,
    ),
  { ssr: false },
);
const CommandCenterModalOutlet = dynamic(
  () =>
    import(
      "@/components/general/shell/command-center/CommandCenterModalOutlet"
    ).then((module) => module.CommandCenterModalOutlet),
  { ssr: false },
);

/** Header becomes opaque once the page has scrolled past this offset. */
const SCROLLED_OFFSET = 24;

/**
 * Console header (web): logo, the main navigation, search, notifications and
 * the signed-in profile (avatar, name and level) or a sign-in button.
 *
 * It starts see-through over the page hero and turns opaque after scrolling.
 * Below `md` the profile moves to the left, navigation moves to the bottom bar
 * (GlobalAppShell) and the header keeps only the profile and the actions.
 */
export default function GlobalShellConsoleHeader() {
  const { t } = useTranslation();
  const userId = useUserId();
  const [{ y }] = useWindowScroll();

  return (
    <div
      className={styles.header}
      data-console-header=""
      data-scrolled={y > SCROLLED_OFFSET ? "" : undefined}
    >
      <CommandCenterContextProvider>
        <CommandCenterModalOutlet />
        <CommandCenter />
      </CommandCenterContextProvider>

      <div className={styles.side}>
        <Link
          href="/home"
          aria-label={t("navigation.home")}
          className={styles.logo}
        >
          <ConsoleWordmark className="h-7 w-auto" />
        </Link>
        {/* Below md the logo hides, so the profile keeps the left side. */}
        <div className={styles.mobileProfile}>
          <ConsoleAccountMenu />
        </div>
      </div>

      <div className={styles.center}>
        <GlobalShellConsoleNav variant="header" />
      </div>

      <div className={cn(styles.side, styles.sideEnd)}>
        {userId && (
          <>
            <TopbarIconButton
              label={t("navigation.search")}
              onClick={toggleSpotlight}
            >
              <NavSearchIcon size={20} />
            </TopbarIconButton>
            <GlobalShellHeaderNotifications />
          </>
        )}
        <div className={styles.desktopProfile}>
          <ConsoleAccountMenu />
        </div>
      </div>
    </div>
  );
}
