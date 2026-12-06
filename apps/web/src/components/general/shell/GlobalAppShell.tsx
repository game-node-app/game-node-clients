import React from "react";
import { AppShell, Container, useMantineTheme } from "@mantine/core";
import GlobalShellHeader from "@/components/general/shell/header/GlobalShellHeader";
import { useDisclosure, useMediaQuery } from "@mantine/hooks";
import GlobalShellFooter from "@/components/general/shell/GlobalShellFooter";
import { Dock } from "@/components/general/shell/navbar/Dock";
import MobileAppHeader from "@/components/general/shell/header/MobileAppHeader";
import { MobileMenuDrawer } from "@/components/general/shell/navbar/MobileMenuDrawer";
import { MobileTabBar } from "@/components/general/shell/navbar/MobileTabBar";
import { useRouter } from "next/router";
import { cn, SettingsModal, useAppExperience } from "@repo/ui";
import dynamic from "next/dynamic";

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
  "/awards",
  "/auth",
  "/oauth/consent",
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
  const { pathname } = useRouter();
  const theme = useMantineTheme();
  const experience = useAppExperience();
  const isConsole = experience === "console";
  const [sidebarOpened, sidebarOpenedUtils] = useDisclosure(false);
  const isDesktop = useMediaQuery(
    `(min-width: ${theme.breakpoints.md})`,
    false,
  );

  if (IGNORED_PATHNAMES.includes(pathname)) {
    return children;
  }

  // Desktop rests collapsed and expands on hover; below `md` the drawer always
  // shows labels.
  const collapsed = isDesktop;

  return (
    <AppShell
      // "alt" lets the Dock run the full viewport height; the header starts
      // after it instead of spanning above it.
      layout={isConsole ? "default" : "alt"}
      header={{
        height: isConsole ? CONSOLE_HEADER_HEIGHT : DEFAULT_HEADER_HEIGHT,
      }}
      footer={{ height: 60, offset: false }}
      navbar={
        isConsole
          ? undefined
          : {
              width: { base: 280, md: 104 },
              breakpoint: "md",
              collapsed: { mobile: true },
            }
      }
      padding={DOCK_GUTTER}
      withBorder={false}
      transitionDuration={150}
      className="pb-[calc(88px+env(safe-area-inset-bottom))] md:pb-0"
      classNames={{
        header: "bg-transparent",
        navbar:
          "bg-transparent [@media(max-width:61.99375em)]:!w-[280px] md:transition-[width] md:ease-in-out",
        main: isConsole
          ? "transition-[padding-inline-start] min-w-0"
          : "transition-[padding-inline-start]",
      }}
    >
      <AppShell.Header>
        {isConsole ? (
          <GlobalShellConsoleHeader />
        ) : (
          <>
            <div className="hidden md:block">
              <GlobalShellHeader
                sidebarOpened={sidebarOpened}
                toggleSidebar={sidebarOpenedUtils.toggle}
              />
            </div>
            <div className="md:hidden">
              <MobileAppHeader onOpenMenu={sidebarOpenedUtils.open} />
            </div>
          </>
        )}
      </AppShell.Header>
      {!isConsole && (
        <AppShell.Navbar>
          <div className="h-full p-4">
            <div className={"sticky top-4 h-[calc(100dvh-32px)]"}>
              <Dock
                collapsed={collapsed}
                onNavigate={sidebarOpenedUtils.close}
              />
            </div>
          </div>
        </AppShell.Navbar>
      )}
      {!isConsole && (
        <MobileMenuDrawer
          opened={sidebarOpened}
          onClose={sidebarOpenedUtils.close}
        />
      )}
      <AppShell.Main
        className={cn(
          isConsole && "overflow-x-clip",
          // Wrapped fits one screen on desktop: leave room for the static footer
          // so the page does not scroll just to reveal it.
          pathname === "/wrapped" &&
            "md:!min-h-[calc(100dvh-var(--app-shell-footer-height,60px))]",
          pathname === "/home" &&
            "[container-type:inline-size] [--app-shell-padding:16px] [--app-shell-header-offset:56px] md:[--app-shell-navbar-offset:104px]",
        )}
      >
        <Container fluid className={"max-w-screen-xl"}>
          {children}
        </Container>
      </AppShell.Main>
      {isConsole ? <GlobalShellConsoleBottomNav /> : <MobileTabBar />}
      <AppShell.Footer
        pos={"static"}
        data-xbox-focus-scope={isConsole ? "true" : undefined}
      >
        <GlobalShellFooter />
      </AppShell.Footer>
      <SettingsModal />
    </AppShell>
  );
};

export default GlobalAppShell;
