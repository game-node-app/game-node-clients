import type {
  DockBadge,
  DockItemDefinition,
} from "@/components/general/shell/navbar/dockItems";
import { Tooltip, UnstyledButton } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { cn } from "@repo/ui";
import Link from "next/link";

const DOCK_BADGE_LABEL_KEYS: Record<
  DockBadge,
  | "navigation.new"
  | "navigation.dock.badgeLive"
  | "navigation.dock.badgeNewFeminine"
  | "guild.earlyAccess.badge"
> = {
  new: "navigation.new",
  live: "navigation.dock.badgeLive",
  newFeminine: "navigation.dock.badgeNewFeminine",
  earlyAccess: "guild.earlyAccess.badge",
};

interface Props {
  item: DockItemDefinition;
  collapsed: boolean;
  active: boolean;
  onActivate?: (item: DockItemDefinition) => void;
}

/**
 * Navigation/Item. Default/hover/active/focus states, the badge pill (open) and
 * the orange dot (collapsed) follow the design reference. Seasonal items reuse
 * the same pill for "Ao vivo", "Novo" and "Nova".
 */
export function DockItem({ item, collapsed, active, onActivate }: Props) {
  const { t } = useTranslation();
  const label = t(item.labelKey, item.labelParams);
  const badgeLabel = item.badge ? t(DOCK_BADGE_LABEL_KEYS[item.badge]) : null;

  const itemClassName = cn(
    "relative flex h-10 w-full items-center rounded-md text-[14px] leading-[normal] transition-colors duration-150",
    "focus-visible:[outline-style:solid] focus-visible:outline-2 focus-visible:[outline-offset:-2px] focus-visible:outline-brand-5",
    "gap-3 px-[14px]",
    active
      ? "bg-nav-raised font-semibold text-nav-text"
      : "font-normal text-nav-muted hover:bg-nav-raised hover:text-nav-text focus-visible:text-nav-text",
  );

  const content = (
    <>
      {/* The active glyph is solid, the others stay outlined. */}
      <item.icon size={20} filled={active} className="shrink-0" />
      {!collapsed && (
        <span className="animate-gn-fade-in motion-reduce:animate-none flex-1 truncate text-left">
          {label}
        </span>
      )}
      {!collapsed && badgeLabel && (
        <span
          data-slot="nav-badge"
          className="animate-gn-fade-in motion-reduce:animate-none flex h-5 shrink-0 items-center whitespace-nowrap rounded-sm bg-nav-accent-subtle px-1.5 text-[12px] font-normal leading-[normal] text-brand-5"
        >
          {badgeLabel}
        </span>
      )}
      {collapsed && item.badge && (
        <span
          aria-hidden="true"
          className="absolute left-[30px] top-2 size-2 rounded-full bg-brand-5"
        />
      )}
    </>
  );

  const handleActivate = () => {
    onActivate?.(item);
  };

  const element =
    item.kind === "link" ? (
      <Link
        href={item.href}
        aria-label={collapsed ? label : undefined}
        aria-current={active ? "page" : undefined}
        data-slot="nav-item"
        data-active={active ? "true" : undefined}
        data-collapsed={collapsed ? "true" : undefined}
        className={itemClassName}
        onClick={handleActivate}
      >
        {content}
      </Link>
    ) : (
      <UnstyledButton
        aria-label={collapsed ? label : undefined}
        data-slot="nav-item"
        data-active={active ? "true" : undefined}
        data-collapsed={collapsed ? "true" : undefined}
        className={itemClassName}
        onClick={handleActivate}
      >
        {content}
      </UnstyledButton>
    );

  if (!collapsed) {
    return element;
  }

  return (
    <Tooltip label={label} position="right" offset={8}>
      {element}
    </Tooltip>
  );
}
