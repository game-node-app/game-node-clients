import GlobalShellHeaderNotifications from "@/components/general/shell/header/GlobalShellHeaderNotifications";
import { TopbarIconButton } from "@/components/general/shell/header/TopbarIconButton";
import { Button } from "@mantine/core";
import { toggleSpotlight } from "@mantine/spotlight";
import { useTranslation } from "@repo/locales";
import {
  authClient,
  cn,
  GameNodeLogo,
  NavSearchIcon,
  useUserId,
} from "@repo/ui";
import { IconMenu2 } from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/router";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { CommandCenterContextProvider } from "../command-center/context/CommandCenterContext";

/**
 * The command center (spotlight + its modals) is closed on first paint and
 * pulls Tiptap/ProseMirror and `@mantine/dates` along, so it is a client-only
 * chunk instead of part of the app entry.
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
    import("../command-center/CommandCenterModalOutlet").then(
      (module) => module.CommandCenterModalOutlet,
    ),
  { ssr: false },
);

interface IGlobalShellHeaderProps {
  sidebarOpened: boolean;
  toggleSidebar: () => void;
}

/**
 * Topbar/Bar (design node 5206:18769): a transparent 56 px bar with the
 * logo (below `md` only; the Dock carries it above), the search button and the notification bell. The burger is only
 * rendered below `md`, where the Dock becomes a drawer.
 */
export default function GlobalShellHeader({
  sidebarOpened,
  toggleSidebar,
}: IGlobalShellHeaderProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const userId = useUserId();
  const session = authClient.useSession();
  const isHome = router.pathname === "/home";
  // Home V5 waits for the session before choosing visitor vs signed-in actions.
  const homeSessionPending = isHome && !userId && session.isPending;
  const [modifierKey, setModifierKey] = useState("Ctrl");

  useEffect(() => {
    const key =
      navigator.platform.startsWith("Mac") || navigator.platform === "iPhone"
        ? "⌘"
        : "Ctrl";

    // Client-only detection: reading navigator during render would cause a hydration mismatch.
    // oxlint-disable-next-line react/set-state-in-effect
    setModifierKey(key);
  }, []);

  return (
    <div
      className={cn(
        "mx-4 flex h-14 items-center gap-2 rounded-md bg-transparent px-4 [&>*:not([data-spacer])]:pointer-events-auto",
        // Line up with the full-bleed feed on phones. `/explore/games` keeps
        // the old Explore chrome.
        router.pathname === "/explore" && "max-sm:mx-0 max-sm:px-1",
      )}
    >
      <CommandCenterContextProvider>
        <CommandCenterModalOutlet />
        {/* V5 Home exposes the search palette to visitors too; other public
            pages keep the previous signed-in-only button. */}
        {(userId || isHome) && <CommandCenter />}
      </CommandCenterContextProvider>
      <TopbarIconButton
        label={t("navigation.menu")}
        aria-expanded={sidebarOpened}
        onClick={toggleSidebar}
        className="md:hidden"
      >
        <IconMenu2 size={20} stroke={1.6} />
      </TopbarIconButton>
      {/* From md up the logo lives at the top of the Dock. */}
      <Link
        href="/home"
        prefetch={false}
        aria-label={t("navigation.home")}
        className="md:hidden"
      >
        <GameNodeLogo className="h-7 w-[72.8px]" />
      </Link>
      <div data-spacer className="flex-1" />
      {!userId && isHome ? (
        homeSessionPending ? null : (
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              aria-label={t("navigation.search")}
              onClick={toggleSpotlight}
              className="flex size-[34px] shrink-0 cursor-pointer items-center justify-center rounded-lg border border-solid border-line bg-paper-7/70 text-foreground transition-colors hover:bg-paper-7/85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-5"
            >
              <NavSearchIcon size={17} />
            </button>
            <Link
              href="/auth"
              prefetch={false}
              className="inline-flex h-10 shrink-0 items-center justify-center rounded-lg bg-foreground/[0.12] px-[18px] text-[14px] font-semibold leading-[1.4] text-foreground no-underline transition-colors hover:bg-foreground/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-5"
            >
              {t("daily.ranking.signIn.signIn")}
            </Link>
            <Link
              href="/auth"
              prefetch={false}
              // Phones only fit one button, like the app's visitor topbar; the
              // hero right below carries the sign-up one.
              className="hidden h-10 shrink-0 items-center justify-center rounded-lg bg-foreground px-[18px] text-[14px] font-semibold leading-[1.4] text-body no-underline transition-colors sm:inline-flex hover:bg-foreground/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-5"
            >
              {t("daily.ranking.signIn.create")}
            </Link>
          </div>
        )
      ) : !userId ? (
        <Button
          component={Link}
          href="/auth"
          prefetch={false}
          variant="outline"
        >
          {t("auth.signIn")}
        </Button>
      ) : null}
      {userId && (
        <>
          <TopbarIconButton
            label={t("navigation.search")}
            tooltip={`${t("navigation.search")} (${modifierKey} K)`}
            onClick={toggleSpotlight}
          >
            <NavSearchIcon size={20} />
          </TopbarIconButton>
          <GlobalShellHeaderNotifications />
        </>
      )}
    </div>
  );
}
