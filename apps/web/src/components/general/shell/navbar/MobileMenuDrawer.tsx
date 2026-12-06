import { Badge, Drawer, Text } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import {
  cn,
  GameNodeLogo,
  getS3StoredUpload,
  useGuildAccess,
  useRecapVisited,
  useSeasonEvents,
  useUserId,
  useUserProfile,
  UserButton,
} from "@repo/ui";
import {
  IconActivity,
  IconAward,
  IconChevronRight,
  IconCloudDownload,
  IconDeviceGamepad2,
  IconHistory,
  IconLayout2,
  IconLibrary,
  IconLogout,
  IconMessage,
  IconMilitaryAward,
  IconNews,
  IconNotebook,
  IconPuzzle,
  IconRobot,
  IconSettings,
  IconShield,
  IconStars,
  IconTrophy,
} from "@tabler/icons-react";
import Link from "next/link";
import type { ComponentType, ReactNode } from "react";
import { version as appVersion } from "../../../../../package.json";

interface Props {
  opened: boolean;
  onClose: () => void;
}

interface RowProps {
  title: string;
  Icon: ComponentType<{ size?: number; stroke?: number; className?: string }>;
  href: string;
  onClick: () => void;
  badgeLabel?: string;
  danger?: boolean;
}

/** Row of the app's `MobileSidebarButton`: 48px, 22px icon, label, badge, chevron. */
function MenuRow({ title, Icon, href, onClick, badgeLabel, danger }: RowProps) {
  return (
    <Link
      href={href}
      onClick={onClick}
      data-slot="nav-item"
      className={cn(
        "flex h-12 w-full items-center gap-4 px-6",
        danger && "text-[var(--gn-mobile-menu-danger)]",
      )}
    >
      <Icon
        size={22}
        stroke={1.6}
        className={cn("shrink-0", !danger && "text-[var(--gn-text)]")}
      />
      <span className="flex-1 truncate">{title}</span>
      {badgeLabel && (
        <Badge size="xs" variant="light">
          {badgeLabel}
        </Badge>
      )}
      {!danger && (
        <IconChevronRight
          size={18}
          aria-hidden
          className="shrink-0 text-dimmed"
        />
      )}
    </Link>
  );
}

function MenuSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="w-full overflow-hidden rounded-3xl bg-paper-8">
      <Text
        data-slot="nav-group-label"
        size="xs"
        fw={600}
        c="dimmed"
        className="px-6 pb-1 pt-4 uppercase tracking-wider"
      >
        {title}
      </Text>
      {children}
    </section>
  );
}

/**
 * Below `md`: the app's side menu (apps/mobile/src/components/sidebar/MobileSidebarMenu.tsx)
 * as a left drawer: profile banner, then rounded sections of 48px rows.
 */
export function MobileMenuDrawer({ opened, onClose }: Props) {
  const { t } = useTranslation();
  const userId = useUserId();
  const season = useSeasonEvents();
  const guildAccess = useGuildAccess();
  const guildEarlyAccess = guildAccess.data?.mode === "supporters";
  const awardsEntry = season.awardsEntry;
  const awardsEvent = season.awardsEvent;
  const recapHref = season.recapHref;
  const recapEntry = season.recapEntry;
  const recapVisited = useRecapVisited(recapEntry?.year ?? null);
  const profile = useUserProfile(userId);
  const banner = profile.data?.banner;
  const bannerSrc = banner
    ? getS3StoredUpload(`${banner.filename}.${banner.extension}`)
    : undefined;
  const newLabel = t("navigation.new");

  return (
    <Drawer
      opened={opened}
      onClose={onClose}
      position="left"
      size="min(86vw, 360px)"
      withCloseButton={false}
      padding={0}
      zIndex={300}
      classNames={{ content: "bg-[var(--gn-mobile-menu-canvas)]" }}
    >
      {userId && (
        <Link
          href={`/profile/${userId}`}
          onClick={onClose}
          className={cn("relative block", bannerSrc && "media-ink")}
          style={{
            backgroundColor: bannerSrc
              ? "var(--gn-media-fade)"
              : "var(--gn-surface)",
            backgroundImage: bannerSrc
              ? `linear-gradient(var(--gn-media-content-scrim), var(--gn-media-content-scrim)), url(${bannerSrc})`
              : undefined,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        >
          <UserButton
            userId={userId}
            count="viewProfile"
            boldName
            className="px-6 pb-5 pt-10"
            avatarProps={{ size: "xl" }}
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 h-8"
            style={{
              background:
                "linear-gradient(to bottom, transparent, var(--gn-mobile-menu-canvas))",
            }}
          />
        </Link>
      )}
      <div className="flex min-h-full w-full flex-col gap-2 bg-[var(--gn-mobile-menu-canvas)] p-2">
        <MenuSection title={t("navigation.sidebar.groups.yourSpace")}>
          <MenuRow
            title={t("navigation.collections")}
            Icon={IconLibrary}
            href="/profile?tab=collections"
            onClick={onClose}
          />
          <MenuRow
            title={t("navigation.reviews")}
            Icon={IconStars}
            href={`/profile/${userId}/reviews`}
            onClick={onClose}
          />
          <MenuRow
            title={t("navigation.journal")}
            Icon={IconNotebook}
            href="/profile?tab=journal"
            onClick={onClose}
          />
          <MenuRow
            title={t("navigation.stats")}
            Icon={IconDeviceGamepad2}
            href={`/profile/${userId}/stats`}
            onClick={onClose}
          />
          <MenuRow
            title={t("library.buttons.importGames")}
            Icon={IconCloudDownload}
            href="/importer"
            onClick={onClose}
          />
        </MenuSection>
        <MenuSection title={t("navigation.sidebar.groups.highlights")}>
          <MenuRow
            title={t("mobile.wrapped.title")}
            Icon={IconLayout2}
            href="/wrapped"
            onClick={onClose}
            badgeLabel={newLabel}
          />
          {recapHref && recapEntry && (
            <MenuRow
              title={t("navigation.recap")}
              Icon={IconHistory}
              href={recapHref}
              onClick={onClose}
              badgeLabel={
                recapVisited ? undefined : t("navigation.dock.badgeNewFeminine")
              }
            />
          )}
          {awardsEntry && awardsEvent && (
            <MenuRow
              title={t("navigation.awards", { year: awardsEvent.year })}
              Icon={IconAward}
              href={awardsEntry.href}
              onClick={onClose}
              badgeLabel={
                awardsEntry.dockBadge === "live"
                  ? t("navigation.dock.badgeLive")
                  : awardsEntry.dockBadge === "new"
                    ? newLabel
                    : undefined
              }
            />
          )}
          <MenuRow
            title={t("navigation.daily")}
            Icon={IconPuzzle}
            href="/daily"
            onClick={onClose}
            badgeLabel={newLabel}
          />
          <MenuRow
            title={t("navigation.guild")}
            Icon={IconShield}
            href="/guild"
            onClick={onClose}
            badgeLabel={
              guildEarlyAccess ? t("guild.earlyAccess.badge") : undefined
            }
          />
          <MenuRow
            title={t("navigation.achievements")}
            Icon={IconTrophy}
            href={`/achievements/${userId}`}
            onClick={onClose}
          />
          <MenuRow
            title={t("navigation.feats")}
            Icon={IconMilitaryAward}
            href={`/feats/${userId}`}
            onClick={onClose}
          />
        </MenuSection>
        <MenuSection title={t("navigation.sidebar.groups.community")}>
          <MenuRow
            title={t("navigation.posts")}
            Icon={IconMessage}
            href="/posts"
            onClick={onClose}
          />
          <MenuRow
            title={t("navigation.activity")}
            Icon={IconActivity}
            href="/activity"
            onClick={onClose}
          />
          <MenuRow
            title={t("navigation.blog")}
            Icon={IconNews}
            href="/blog"
            onClick={onClose}
          />
        </MenuSection>
        <MenuSection title={t("navigation.sidebar.groups.tools")}>
          <MenuRow
            title={t("mcp.title")}
            Icon={IconRobot}
            href="/mcp"
            onClick={onClose}
            badgeLabel={newLabel}
          />
        </MenuSection>
        <MenuSection title={t("navigation.sidebar.groups.account")}>
          <MenuRow
            title={t("navigation.settings")}
            Icon={IconSettings}
            href="/preferences"
            onClick={onClose}
          />
          {userId && (
            <MenuRow
              title={t("actions.logout")}
              Icon={IconLogout}
              href="/auth/logout"
              danger
              onClick={onClose}
            />
          )}
        </MenuSection>
        <div className="mt-auto flex flex-col items-center gap-1.5 px-6 pb-6 pt-4">
          <GameNodeLogo style={{ width: 56, opacity: 0.45 }} />
          <Text size="xs" c="dimmed" fw={500}>
            {t("navigation.sidebar.version", { version: appVersion })}
          </Text>
        </div>
      </div>
    </Drawer>
  );
}
