import { Fragment } from "react";
import { Drawer, Tooltip, UnstyledButton } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { useTranslation } from "@repo/locales";
import { cn, useSettingsModalState } from "@repo/ui";
import { IconDots } from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/router";
import {
  DOCK_UTILITY_ITEMS,
  isDockItemActive,
  type DockBadge,
  type DockItemDefinition,
} from "./dockItems";
import { useDockGroups } from "./useDockGroups";
import styles from "./GlobalShellConsoleNav.module.css";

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

export type ConsoleNavVariant = "header" | "bottom";

interface Props {
  variant: ConsoleNavVariant;
}

/**
 * Console navigation: the Dock destinations as an icon row. The header uses
 * it between the logo and the account block; below `md` the same destinations
 * move to the fixed bottom bar. Every Dock link and utility action stays
 * reachable, including the seasonal and premium entries.
 */
export function GlobalShellConsoleNav({ variant }: Props) {
  const { t } = useTranslation();
  const groups = useDockGroups();

  if (variant === "bottom") return <ConsoleBottomTabs groups={groups} />;

  return (
    <nav
      aria-label={t("navigation.dock.title")}
      className={cn(styles.strip, styles.headerStrip)}
    >
      {groups.map((group, index) => (
        <Fragment key={group.id}>
          {index > 0 && <span aria-hidden="true" className={styles.divider} />}
          {group.items.map((item) => (
            <ConsoleNavItem key={item.id} item={item} variant={variant} />
          ))}
        </Fragment>
      ))}
      <span aria-hidden="true" className={styles.divider} />
      {DOCK_UTILITY_ITEMS.map((item) => (
        <ConsoleNavItem key={item.id} item={item} variant={variant} />
      ))}
    </nav>
  );
}

/** Destinations with their own tab on phones; the rest sit under "More". */
const PRIMARY_TAB_IDS = ["home", "explore", "daily", "library"];

/**
 * Phone tab bar in the Xbox app's shape: a few labelled tabs that always fit,
 * and a sheet with every other Dock destination.
 */
function ConsoleBottomTabs({
  groups,
}: {
  groups: ReturnType<typeof useDockGroups>;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const [opened, { open, close }] = useDisclosure(false);
  const items = [
    ...groups.flatMap((group) => group.items),
    ...DOCK_UTILITY_ITEMS,
  ];
  const primary = PRIMARY_TAB_IDS.flatMap(
    (id) => items.find((item) => item.id === id) ?? [],
  );
  const rest = items.filter((item) => !PRIMARY_TAB_IDS.includes(item.id));
  const restActive = rest.some((item) =>
    isDockItemActive(item, router.pathname, router.query),
  );

  return (
    <nav aria-label={t("navigation.dock.title")} className={styles.bottomStrip}>
      {primary.map((item) => (
        <ConsoleNavItem key={item.id} item={item} variant={"bottom"} />
      ))}
      <UnstyledButton
        aria-haspopup={"dialog"}
        aria-expanded={opened}
        className={cn(styles.item, styles.tab, restActive && styles.active)}
        onClick={open}
      >
        <IconDots size={22} aria-hidden />
        <span className={styles.label}>{t("navigation.more")}</span>
      </UnstyledButton>
      <Drawer
        opened={opened}
        onClose={close}
        position={"bottom"}
        size={"auto"}
        title={t("navigation.more")}
      >
        <div className={styles.sheet} data-xbox-focus-scope={"true"}>
          {rest.map((item) => (
            <ConsoleNavItem
              key={item.id}
              item={item}
              variant={"sheet"}
              onSelect={close}
            />
          ))}
        </div>
      </Drawer>
    </nav>
  );
}

function ConsoleNavItem({
  item,
  variant,
  onSelect,
}: {
  item: DockItemDefinition;
  variant: ConsoleNavVariant | "sheet";
  onSelect?: () => void;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const settings = useSettingsModalState();
  const active = isDockItemActive(item, router.pathname, router.query);
  const label = t(item.labelKey, item.labelParams);
  const badgeLabel = item.badge ? t(DOCK_BADGE_LABEL_KEYS[item.badge]) : null;
  const ariaLabel = badgeLabel ? `${label} (${badgeLabel})` : label;

  const content = (
    <>
      <item.icon size={variant === "header" ? 20 : 22} />
      {item.badge && <span aria-hidden="true" className={styles.badge} />}
      {variant !== "header" && <span className={styles.label}>{label}</span>}
    </>
  );

  const itemClassName = cn(
    styles.item,
    variant !== "header" && styles.tab,
    active && styles.active,
  );

  const element =
    item.kind === "link" ? (
      <Link
        href={item.href}
        aria-label={ariaLabel}
        aria-current={active ? "page" : undefined}
        className={itemClassName}
        onClick={onSelect}
      >
        {content}
      </Link>
    ) : (
      <UnstyledButton
        aria-label={ariaLabel}
        className={itemClassName}
        onClick={() => {
          onSelect?.();
          settings.open(item.action);
        }}
      >
        {content}
      </UnstyledButton>
    );

  // Phone tabs are touch-first: no hover tooltip that could stick.
  if (variant !== "header") {
    return element;
  }

  return (
    <Tooltip label={label} position="bottom" offset={6}>
      {element}
    </Tooltip>
  );
}
