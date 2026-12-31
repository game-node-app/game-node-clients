import React, { useEffect, useState } from "react";
import { AppShell, Container, useMantineTheme } from "@mantine/core";
import GlobalShellHeader from "@/components/general/shell/header/GlobalShellHeader";
import { useDisclosure, useMediaQuery, useWindowEvent } from "@mantine/hooks";
import GlobalShellFooter from "@/components/general/shell/GlobalShellFooter";
import { ShellBackground } from "@/components/general/shell/ShellBackground";
import { Dock } from "@/components/general/shell/navbar/Dock";
import { useRouter } from "next/router";
import { cn, useAppExperience } from "@repo/ui";
import dynamic from "next/dynamic";

/**
 * Settings is a closed modal that drags Tiptap/ProseMirror and
 * `@mantine/dates` into whichever route imports it, so it lives in its own
 * chunk and only mounts while `?settings=<tab>` is in the URL.
 */
const SettingsModal = dynamic(
  () =>
    import("@repo/ui/lazy/SettingsModal").then(
      (module) => module.SettingsModal,
    ),
  { ssr: false },
);

/**
 * Console shell pieces are their own chunks: `gamenode` never imports them, so
 * their CSS Modules and components are absent from its network log. The
 * console header/nav modules are only rendered when the active experience is
 * `console`.
 */
const GlobalShellConsoleHeader = dynamic(
  () => import("@/components/general/shell/header/GlobalShellConsoleHeader"),
);
const GlobalShellConsoleBottomNav = dynamic(
  () => import("@/components/general/shell/navbar/GlobalShellConsoleBottomNav"),
);

const IGNORED_PATHNAMES = [
  "/",
  "/about",
  "/premium",
  "/desktop",
  "/downloads",
  "/awards",
  "/auth",
  "/oauth/consent",
  // Onboarding is a full-screen flow with its own top bar and safe areas.
  "/wizard/init",
];

const DEFAULT_HEADER_HEIGHT = 56;
const CONSOLE_HEADER_HEIGHT = 64;
const DOCK_GUTTER = 16;

/**
 * https://mantine.dev/core/app-shell/
 * @param children - The main content of the page
 * @constructor
 */
const GlobalAppShell = ({ children }: { children: React.ReactNode }) => {
  const { pathname, query } = useRouter();
  const theme = useMantineTheme();
  const experience = useAppExperience();
  const isConsole = experience === "console";
  const [sidebarOpened, sidebarOpenedUtils] = useDisclosure(false);
  const isDesktop = useMediaQuery(
    `(min-width: ${theme.breakpoints.md})`,
    false,
  );

  // On phones the transparent topbar sits over the content, so it is filled
  // once the page scrolls.
  const [scrolled, setScrolled] = useState(false);
  // Also run from the effect below: a restored scroll position fires no event.
  // oxlint-disable-next-line react/set-state-in-effect
  const syncScrolled = () => setScrolled(window.scrollY > 0);
  useWindowEvent("scroll", syncScrolled, { passive: true });
  useEffect(syncScrolled, [pathname]);

  if (IGNORED_PATHNAMES.includes(pathname)) {
    return children;
  }

  return (
    <AppShell
      // The Dock runs the full height (it carries the logo); the topbar starts
      // after it.
      layout={isConsole ? "default" : "alt"}
      header={{
        height: isConsole ? CONSOLE_HEADER_HEIGHT : DEFAULT_HEADER_HEIGHT,
      }}
      footer={{ height: 60, offset: false }}
      navbar={
        isConsole
          ? undefined
          : {
              // Desktop reserves the collapsed Dock; hovering opens it over the page.
              width: { base: 280, md: 104 },
              breakpoint: "md",
              collapsed: { mobile: !sidebarOpened },
            }
      }
      padding={DOCK_GUTTER}
      withBorder={false}
      transitionDuration={150}
      className={
        isConsole
          ? "pb-[calc(88px+env(safe-area-inset-bottom))] md:pb-0"
          : undefined
      }
      classNames={{
        // The default topbar is transparent: let clicks on its empty area
        // reach page content lifted under it (the feed tabs). Below `xl` the
        // feed scrolls under it, so it is filled there. `/explore/games` keeps
        // the old Explore chrome.
        header: cn(
          "bg-transparent md:transition-[margin-inline-start]",
          !isConsole && "pointer-events-none",
          !isConsole && scrolled && "max-md:pointer-events-auto max-md:bg-body",
          !isConsole &&
            pathname === "/explore" &&
            "max-xl:pointer-events-auto max-xl:bg-body",
        ),
        navbar:
          "bg-transparent [@media(max-width:61.99375em)]:!w-[280px] md:overflow-visible md:transition-[width] md:ease-in-out",
        main: isConsole
          ? "transition-[padding-inline-start] min-w-0"
          : "transition-[padding-inline-start]",
      }}
    >
      <ShellBackground />
      <AppShell.Header>
        {isConsole ? (
          <GlobalShellConsoleHeader />
        ) : (
          <GlobalShellHeader
            sidebarOpened={sidebarOpened}
            toggleSidebar={sidebarOpenedUtils.toggle}
          />
        )}
      </AppShell.Header>
      {!isConsole && (
        <AppShell.Navbar>
          <div className="h-full p-4">
            <div className={"sticky top-4 h-[calc(100dvh-32px)]"}>
              {/* Below md the drawer always shows labels. */}
              <Dock
                collapsible={isDesktop}
                onNavigate={sidebarOpenedUtils.close}
              />
            </div>
          </div>
        </AppShell.Navbar>
      )}
      {!isConsole && sidebarOpened && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[99] bg-media-scrim/40 md:hidden"
          onClick={sidebarOpenedUtils.close}
        />
      )}
      <AppShell.Main
        className={cn(
          (isConsole || pathname === "/home" || pathname === "/reviews") &&
            "overflow-x-clip",
          // the home/reviews heroes size their full-bleed art from 100cqw
          (pathname === "/home" || pathname === "/reviews") &&
            "[container-type:inline-size]",
          // The footer sits below the main area, so short pages fit one screen
          // only if the main area leaves room for it (and the console bottom bar).
          pathname !== "/wrapped" &&
            (isConsole
              ? "!min-h-[calc(100dvh-var(--app-shell-footer-height,0px)-88px-env(safe-area-inset-bottom))] md:!min-h-[calc(100dvh-var(--app-shell-footer-height,0px))]"
              : "!min-h-[calc(100dvh-var(--app-shell-footer-height,0px))]"),
        )}
      >
        {/* Grows past `xl` on wide monitors so ultrawide screens are not mostly
            empty, but stays close to the familiar card size: the container and
            the grid column counts grow together (`2xl`/`3xl`). */}
        <Container
          fluid
          className={cn(
            // Phones keep a single 16px gutter (the shell `padding`); the Container's
            // own inline padding would double it.
            "max-w-screen-xl 2xl:max-w-[110rem] 3xl:max-w-[130rem]",
            // The reviews page cancels the shell padding for its full-bleed art,
            // so there the Container's padding is the gutter.
            pathname !== "/reviews" && "max-md:!px-0",
            pathname === "/reviews" && "min-[1800px]:max-w-[1760px]",
          )}
        >
          {children}
        </Container>
      </AppShell.Main>
      {isConsole && <GlobalShellConsoleBottomNav />}
      <AppShell.Footer
        pos={"static"}
        // The Wrapped editor fills the window on wide screens.
        // The `alt` layout starts the footer after the Dock column: paint it
        // to the window edge and keep only its content clear of the Dock.
        className={cn(
          "!ms-0 ps-[var(--app-shell-navbar-offset,0px)]",
          pathname === "/wrapped" && "[@media(min-width:80em)]:hidden",
        )}
        data-xbox-focus-scope={isConsole ? "true" : undefined}
      >
        <GlobalShellFooter />
      </AppShell.Footer>
      {query.settings != null && <SettingsModal />}
    </AppShell>
  );
};

export default GlobalAppShell;
