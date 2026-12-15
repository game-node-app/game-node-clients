import { Skeleton } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import {
  GameNodeLogo,
  Link,
  UserAvatar,
  useAuthPath,
  useRouter,
} from "@repo/ui";
import { IconCamera, IconSearch } from "@tabler/icons-react";
import { openMainMenu } from "@/util/closeMainMenu";

export type HomeV5TopbarState =
  | "loading"
  | "signedIn"
  | "firstVisit"
  | "visitor";

interface Props {
  state: HomeV5TopbarState;
  userId?: string;
  /** First letter shown by the M3 initial avatar. */
  userInitial?: string;
  onCamera?: () => void;
}

// The bar floats over the hero art: the media scrim keeps the media ink
// readable in every theme (paper wash in Ruins, dark scrim in GameNode).
const TOPBAR_ROW =
  "media-ink flex h-[60px] items-center justify-between gap-3 bg-media-content-scrim px-4";

const ICON_BUTTON =
  "flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-media-scrim/60 p-0 text-media no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

const TITLE =
  "m-0 min-w-0 truncate text-[20px] font-semibold leading-[1.4] text-media";

/**
 * Floating topbar of Home V5 on mobile (Figma M1/M2/M3): drawn over the hero
 * artwork with the media token pair. Signed in shows the menu avatar + "Início"
 * and search/camera (M1), first visit shows the initial avatar + "Início" and
 * search (M3), visitors show the GAME/NODE wordmark, search and "Entrar" (M2).
 */
export function HomeV5MobileTopbar({
  state,
  userId,
  userInitial,
  onCamera,
}: Props) {
  const { t } = useTranslation();
  const authPath = useAuthPath();
  const router = useRouter();
  const current = router.asPath ?? router.pathname;
  const loginHref = `${authPath}?redirectTo=${encodeURIComponent(current)}`;

  if (state === "loading") {
    return (
      <div data-home-v5-topbar="loading" aria-hidden className={TOPBAR_ROW}>
        <div className={"flex items-center gap-3"}>
          <Skeleton height={34} circle width={34} />
          <Skeleton height={18} width={64} radius={"sm"} />
        </div>
        <div className={"flex items-center gap-2"}>
          <Skeleton height={40} circle width={40} />
          <Skeleton height={40} circle width={40} />
        </div>
      </div>
    );
  }

  if (state === "visitor") {
    return (
      <div data-home-v5-topbar="visitor" className={TOPBAR_ROW}>
        <Link
          href={"/home"}
          absolute
          aria-label={t("navigation.home")}
          className={"inline-flex shrink-0 items-center no-underline"}
        >
          <GameNodeLogo className={"h-6 w-auto"} />
        </Link>
        <div className={"flex shrink-0 items-center gap-2"}>
          <Link
            href={"/search"}
            aria-label={t("common.search")}
            className={ICON_BUTTON}
          >
            <IconSearch size={18} aria-hidden />
          </Link>
          <Link
            href={loginHref}
            absolute
            className={
              "inline-flex h-10 shrink-0 items-center justify-center rounded-lg bg-media/15 px-[18px] text-[14px] font-semibold leading-[1.4] whitespace-nowrap text-media no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            }
          >
            {t("actions.login")}
          </Link>
        </div>
      </div>
    );
  }

  const firstVisit = state === "firstVisit";

  return (
    <div data-home-v5-topbar={state} className={TOPBAR_ROW}>
      <div className={"flex min-w-0 items-center gap-3"}>
        <button
          type={"button"}
          onClick={() => {
            openMainMenu().catch(console.error);
          }}
          aria-label={t("navigation.menu")}
          className={
            "flex size-[34px] shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          }
        >
          {firstVisit ? (
            <span
              aria-hidden
              className={
                "flex size-full items-center justify-center rounded-full bg-media/25 text-[15px] font-semibold leading-[1.4] text-media"
              }
            >
              {userInitial || "?"}
            </span>
          ) : (
            <UserAvatar userId={userId} size={34} radius={"xl"} />
          )}
        </button>
        <p className={TITLE}>{t("navigation.home")}</p>
      </div>
      <div className={"flex shrink-0 items-center gap-2"}>
        <Link
          href={"/search"}
          aria-label={t("common.search")}
          className={ICON_BUTTON}
        >
          <IconSearch size={18} aria-hidden />
        </Link>
        {!firstVisit && (
          <button
            type={"button"}
            onClick={onCamera}
            aria-label={t("captures.common.uploadShort")}
            className={ICON_BUTTON}
          >
            <IconCamera size={18} aria-hidden />
          </button>
        )}
      </div>
    </div>
  );
}
