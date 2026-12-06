import { useTranslation } from "@repo/locales";
import { cn, useInfiniteAggregatedNotifications } from "@repo/ui";
import { Indicator } from "@mantine/core";
import {
  IconBell,
  IconHome,
  IconLayout2,
  IconLibrary,
  IconTrendingUp,
} from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/router";
import type { ComponentType } from "react";

type TabLabelKey =
  | "navigation.library"
  | "navigation.explore"
  | "navigation.home"
  | "notifications.title"
  | "mobile.wrapped.title";

interface Tab {
  id: string;
  href: string;
  labelKey: TabLabelKey;
  icon: ComponentType<{ size?: number; stroke?: number }>;
}

const MAX_BADGE_COUNT = 99;

// Same five tabs, same order, as the native app (apps/mobile/src/Tabs.tsx).
const TABS: Tab[] = [
  {
    id: "library",
    href: "/library",
    labelKey: "navigation.library",
    icon: IconLibrary,
  },
  {
    id: "explore",
    href: "/explore",
    labelKey: "navigation.explore",
    icon: IconTrendingUp,
  },
  { id: "home", href: "/home", labelKey: "navigation.home", icon: IconHome },
  {
    id: "notifications",
    href: "/notifications",
    labelKey: "notifications.title",
    icon: IconBell,
  },
  {
    id: "wrapped",
    href: "/wrapped",
    labelKey: "mobile.wrapped.title",
    icon: IconLayout2,
  },
];

// Routes where the app slides the tab bar away (blog articles, the Wrapped/Recap editor).
const HIDDEN_PREFIXES = ["/blog/", "/recap"];

function useUnreadCount() {
  const query = useInfiniteAggregatedNotifications();
  const data = query.isPlaceholderData ? undefined : query.data;

  return data?.pages[0]?.unreadCount ?? 0;
}

/**
 * Floating pill tab bar below `md`, copied from the native app
 * (apps/mobile/src/components/globals.css, `ion-tab-bar`): 64px high, 16px
 * side inset, 8px above the safe area, 1px border, solid brand pill on the
 * active tab. GlobalAppShell reserves 88px + safe area at the end of the page.
 */
export function MobileTabBar() {
  const { t } = useTranslation();
  const { pathname } = useRouter();
  const unreadCount = useUnreadCount();
  const hidden = HIDDEN_PREFIXES.some((prefix) => pathname.startsWith(prefix));

  return (
    <nav
      aria-label={t("navigation.dock.title")}
      data-slot="mobile-tab-bar"
      inert={hidden}
      aria-hidden={hidden ? "true" : undefined}
      className={cn(
        "fixed inset-x-4 bottom-[calc(8px+env(safe-area-inset-bottom))] z-[90] flex h-16 items-center gap-1 rounded-full border border-[var(--gn-border)] bg-nav-surface px-2 md:hidden",
        "transition-[transform,opacity] duration-[320ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
        hidden &&
          "pointer-events-none translate-y-[calc(100%+24px+env(safe-area-inset-bottom))] opacity-0",
      )}
    >
      {TABS.map((tab) => {
        const active =
          pathname === tab.href || pathname.startsWith(`${tab.href}/`);
        const label =
          tab.id === "notifications" && unreadCount > 0
            ? t("notifications.bellLabel", { count: unreadCount })
            : t(tab.labelKey);

        return (
          <Link
            key={tab.id}
            href={tab.href}
            aria-label={label}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-[calc(100%-16px)] flex-1 items-center justify-center rounded-full transition-colors duration-[180ms]",
              active
                ? "bg-brand-5 text-[var(--gn-brand-filled-text)]"
                : "text-[var(--gn-mobile-tab-text)]",
            )}
          >
            {tab.id === "notifications" ? (
              <Indicator
                aria-hidden="true"
                disabled={unreadCount === 0}
                label={
                  unreadCount > MAX_BADGE_COUNT
                    ? `${MAX_BADGE_COUNT}+`
                    : unreadCount
                }
                size={16}
                offset={2}
              >
                <tab.icon size={24} stroke={1.8} />
              </Indicator>
            ) : (
              <tab.icon size={24} stroke={1.8} />
            )}
          </Link>
        );
      })}
    </nav>
  );
}
