import { Button } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { authClient, UserAvatar, useUserId } from "@repo/ui";
import { IconSearch } from "@tabler/icons-react";
import Link from "next/link";
import { useRouter } from "next/router";

interface Props {
  onOpenMenu: () => void;
}

const TITLE_KEYS = {
  "/home": "navigation.home",
  "/library": "navigation.library",
  "/explore": "navigation.explore",
  "/notifications": "notifications.title",
  "/search": "navigation.search",
  "/wrapped": "mobile.wrapped.title",
} as const;

/**
 * Below `md`: the app's `AppPage` toolbar (apps/mobile/src/components/general/AppPage.tsx).
 * Avatar button that opens the side menu (or a login button when signed out)
 * at the start, the tab title, and the search icon at the end.
 */
export default function MobileAppHeader({ onOpenMenu }: Props) {
  const { t } = useTranslation();
  const router = useRouter();
  const userId = useUserId();
  const { isPending } = authClient.useSession();
  const signedOut = !isPending && userId == undefined;
  const titleKey = (
    Object.keys(TITLE_KEYS) as (keyof typeof TITLE_KEYS)[]
  ).find((path) => router.pathname === path);

  return (
    <div
      data-slot="mobile-app-header"
      className="flex h-14 items-center gap-2 bg-[var(--gn-body)] px-2 md:hidden"
    >
      {signedOut ? (
        <Button
          component={Link}
          href="/auth"
          radius="xl"
          size="sm"
          className="ml-2 h-10 min-w-[88px] px-[18px] font-bold"
        >
          {t("actions.loginCta")}
        </Button>
      ) : (
        <button
          type="button"
          aria-label={t("navigation.menu")}
          onClick={onOpenMenu}
          className="flex size-11 items-center justify-center rounded-full"
        >
          <UserAvatar userId={userId} size={32} radius="xl" />
        </button>
      )}
      <span className="flex-1 truncate text-center text-[17px] font-semibold text-[var(--gn-text)]">
        {titleKey ? t(TITLE_KEYS[titleKey]) : ""}
      </span>
      {router.pathname === "/search" ? (
        <span className="size-11" aria-hidden />
      ) : (
        <button
          type="button"
          aria-label={t("common.search")}
          onClick={() => void router.push("/search")}
          className="flex size-11 items-center justify-center rounded-full text-dimmed"
        >
          <IconSearch size={24} strokeWidth={3} />
        </button>
      )}
    </div>
  );
}
