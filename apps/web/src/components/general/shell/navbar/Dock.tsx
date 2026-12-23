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
import {
  cn,
  GameNodeLogo,
  GameNodeMark,
  useSettingsModalState,
  useUserId,
} from "@repo/ui";
import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useRef, useState } from "react";
import classes from "./Dock.module.css";

/** Hover intent: passing the pointer over the Dock on the way elsewhere does not open it. */
const DOCK_HOVER_OPEN_MS = 120;

interface Props {
  /**
   * Desktop: the Dock rests collapsed and opens over the page while the
   * pointer (or keyboard focus) is on it. The mobile drawer is always open.
   */
  collapsible: boolean;
  /** Called after an item activation; the mobile drawer uses it to close. */
  onNavigate?: () => void;
}

/**
 * Navigation/Dock, open (5206:18785) and collapsed (5211:15029).
 * The shell owns width/sticky positioning; the Dock fills the available
 * height and scrolls only its groups area when the viewport is short.
 */
export function Dock({ collapsible, onNavigate }: Props) {
  const { t } = useTranslation();
  const router = useRouter();
  const userId = useUserId();
  const settings = useSettingsModalState();
  const groups = useDockGroups();
  const [expanded, setExpanded] = useState(false);
  const timeout = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timeout.current), []);

  const collapsed = collapsible && !expanded;
  const navRef = useRef<HTMLElement>(null);
  // The account menu renders in a portal, outside the Dock: reaching it (or
  // focusing it) leaves the Dock, which must stay open under the menu.
  const accountMenuOpenRef = useRef(false);

  const open = (delay: number) => {
    clearTimeout(timeout.current);
    if (expanded) return;
    timeout.current = setTimeout(() => setExpanded(true), delay);
  };

  const close = () => {
    if (accountMenuOpenRef.current) return;
    clearTimeout(timeout.current);
    // no exit phase: the width transition closes the panel over the icons
    setExpanded(false);
  };

  const handleActivate = (item: DockItemDefinition) => {
    if (item.kind === "action") {
      settings.open(item.action);
    }

    onNavigate?.();
  };

  return (
    <nav
      ref={navRef}
      aria-label={t("navigation.dock.title")}
      data-collapsed={collapsed ? "true" : undefined}
      onPointerEnter={
        collapsible
          ? (e) => e.pointerType === "mouse" && open(DOCK_HOVER_OPEN_MS)
          : undefined
      }
      onPointerLeave={
        collapsible
          ? (e) =>
              e.pointerType === "mouse" &&
              // only keyboard focus keeps it open: a clicked item keeps focus too
              !e.currentTarget.querySelector(":focus-visible") &&
              close()
          : undefined
      }
      onFocus={
        collapsible
          ? (e) => e.target.matches(":focus-visible") && open(0)
          : undefined
      }
      onBlur={
        collapsible
          ? (e) => !e.currentTarget.contains(e.relatedTarget) && close()
          : undefined
      }
      className={cn(
        classes.dock,
        "flex h-full min-h-0 shrink-0 flex-col gap-4 rounded-md border border-nav-border bg-nav-surface",
        collapsed ? "w-[72px] px-3 py-4" : "w-[248px] p-4",
      )}
    >
      <div
        className={cn(
          "flex shrink-0 items-center",
          collapsed ? "justify-center" : "gap-1",
        )}
      >
        {/* The logo heads the Dock (the small mark while collapsed); the topbar
            only shows it below md. */}
        <div data-slot="nav-title" className="flex flex-1 items-center">
          <Link
            href="/home"
            prefetch={false}
            aria-label={t("navigation.home")}
            onClick={onNavigate}
            className={cn(
              "flex h-10 items-center rounded-sm focus-visible:[outline-style:solid] focus-visible:outline-2 focus-visible:outline-brand-5",
              collapsed && "mx-auto",
            )}
          >
            {collapsed ? (
              <GameNodeMark aria-hidden className="h-6 w-auto" />
            ) : (
              <GameNodeLogo className="h-7 w-[72.8px]" />
            )}
          </Link>
        </div>
      </div>
      {/* -mr-2/pr-2 move the scrollbar into the Dock padding so it never overlaps the icons.
          The list never scrolls sideways: a wide scrollbar shrinks the content box, and
          without `overflow-x-hidden` the collapsed badge dots would add a horizontal bar. */}
      <div
        className={cn(
          classes.scrollArea,
          "-mr-2 flex min-h-0 flex-1 flex-col gap-4 overflow-x-hidden overflow-y-auto pr-2",
          // room above the list so the raised first divider is not clipped
          collapsed && "-mt-3 pt-3",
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
      <div
        className={cn("flex shrink-0 flex-col", collapsed ? "gap-1" : "gap-4")}
      >
        {DOCK_UTILITY_ITEMS.map((item) => (
          <DockItem
            key={item.id}
            item={item}
            collapsed={collapsed}
            active={isDockItemActive(item, router.pathname, router.query)}
            onActivate={handleActivate}
          />
        ))}
        {collapsed && userId && (
          <div aria-hidden="true" className="h-px w-full bg-nav-border" />
        )}
        <DockAccount
          collapsed={collapsed}
          onNavigate={onNavigate}
          onMenuChange={(menuOpen) => {
            accountMenuOpenRef.current = menuOpen;
            // the menu closed away from the Dock: collapse it now
            if (
              !menuOpen &&
              collapsible &&
              !navRef.current?.matches(":hover")
            ) {
              close();
            }
          }}
        />
      </div>
    </nav>
  );
}
