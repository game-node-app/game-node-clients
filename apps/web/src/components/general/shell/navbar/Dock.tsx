import classes from "./Dock.module.css";
import { DockBrandMark } from "@/components/general/shell/navbar/DockBrandMark";
import { DockAccount } from "@/components/general/shell/navbar/DockAccount";
import { DockGroup } from "@/components/general/shell/navbar/DockGroup";
import { DockItem } from "@/components/general/shell/navbar/DockItem";
import {
  DOCK_UTILITY_ITEMS,
  isDockItemActive,
  type DockItemDefinition,
} from "@/components/general/shell/navbar/dockItems";
import { useDockGroups } from "@/components/general/shell/navbar/useDockGroups";
import { useTranslation } from "@repo/locales";
import { cn, GameNodeLogo, useSettingsModalState, useUserId } from "@repo/ui";
import Link from "next/link";
import { useRouter } from "next/router";
import { useState } from "react";

interface Props {
  /**
   * Resting state of the desktop Dock. A collapsed Dock expands as an overlay
   * while hovered, focused or while its account menu is open.
   */
  collapsed: boolean;
  /** Called after an item activation; the mobile drawer uses it to close. */
  onNavigate?: () => void;
}

function isKeyboardFocus(target: EventTarget): boolean {
  try {
    return (target as Element).matches(":focus-visible");
  } catch {
    return true;
  }
}

/**
 * Navigation/Dock, open (5206:18785) and collapsed (5211:15029).
 * The shell owns width/sticky positioning; the Dock fills the available
 * height and scrolls only its groups area when the viewport is short.
 */
export function Dock({ collapsed: restCollapsed, onNavigate }: Props) {
  const { t } = useTranslation();
  const router = useRouter();
  const userId = useUserId();
  const settings = useSettingsModalState();
  const groups = useDockGroups();
  const [hovered, setHovered] = useState(false);
  const [focusWithin, setFocusWithin] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const collapsed = restCollapsed && !hovered && !focusWithin && !menuOpen;

  const handleActivate = (item: DockItemDefinition) => {
    if (item.kind === "action") {
      settings.open(item.action);
    }

    onNavigate?.();
  };

  return (
    <nav
      aria-label={t("navigation.dock.title")}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => {
        setHovered(false);
        setFocusWithin(false);
      }}
      onFocus={(event) => {
        // A mouse click also focuses the link and, since the Dock outlives the
        // navigation, the focus stays there: counting it kept the Dock open after
        // the pointer left. Only keyboard focus keeps it expanded.
        if (isKeyboardFocus(event.target)) setFocusWithin(true);
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setFocusWithin(false);
        }
      }}
      className={cn(
        classes.dock,
        "relative z-10 flex h-full min-h-0 shrink-0 flex-col gap-4 overflow-hidden border border-nav-border bg-nav-surface",
        // Only the width animates. Padding and every item's inner layout are the
        // same open or collapsed, so the icons stay where they are while the
        // background grows or shrinks, instead of re-centring on a box that is
        // still moving.
        "px-3 py-4 transition-[width] duration-200 ease-in-out motion-reduce:transition-none",
        // On desktop the Dock floats over the page so expanding it never shifts the content.
        "md:absolute md:inset-y-0 md:left-0",
        collapsed ? "w-[72px]" : "w-[248px]",
      )}
    >
      <div className="flex shrink-0 items-center gap-1">
        <Link
          href="/home"
          aria-label={t("navigation.home")}
          data-slot="nav-title"
          onClick={onNavigate}
          className={cn(
            "flex h-10 items-center rounded-md focus-visible:[outline-style:solid] focus-visible:outline-2 focus-visible:outline-brand-5",
            collapsed ? "flex-1 justify-center" : "flex-1 pl-2",
          )}
        >
          {collapsed ? (
            <DockBrandMark className="animate-gn-fade-in motion-reduce:animate-none" />
          ) : (
            <GameNodeLogo className="h-7 w-[72.8px] animate-gn-fade-in motion-reduce:animate-none" />
          )}
        </Link>
      </div>
      {/* -mr-2/pr-2 move the scrollbar into the Dock padding so it never overlaps the icons. */}
      <div
        className={cn(
          "-mr-2 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pr-2",
          // Collapsed, the bar would sit on top of the icons: it scrolls with the
          // wheel or keyboard but draws no track.
          collapsed
            ? "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            : "[scrollbar-width:thin]",
        )}
      >
        {groups.map((group) => (
          <DockGroup
            key={group.id}
            label={t(group.labelKey)}
            collapsed={collapsed}
          >
            {group.items.map((item) => (
              <DockItem
                key={item.id}
                item={item}
                collapsed={collapsed}
                active={isDockItemActive(item, router.pathname, router.query)}
                onActivate={handleActivate}
              />
            ))}
          </DockGroup>
        ))}
      </div>
      <div className="flex shrink-0 flex-col gap-2">
        {DOCK_UTILITY_ITEMS.map((item) => (
          <DockItem
            key={item.id}
            item={item}
            collapsed={collapsed}
            active={isDockItemActive(item, router.pathname, router.query)}
            onActivate={handleActivate}
          />
        ))}
        {userId && (
          <div
            aria-hidden="true"
            className={cn(
              "h-px w-full bg-nav-border transition-opacity duration-200",
              collapsed ? "opacity-100" : "opacity-0",
            )}
          />
        )}
        <DockAccount
          collapsed={collapsed}
          onNavigate={onNavigate}
          onMenuOpenChange={setMenuOpen}
        />
      </div>
    </nav>
  );
}
