import { useTranslation } from "@repo/locales";
import { IconArrowLeft, IconPencil, IconSearch } from "@tabler/icons-react";
import { useRedirectToAuth } from "#@/components/auth/hooks/useRedirectToAuth";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { Link, useRouter } from "#@/util";

const TOPBAR_ROW =
  "media-ink flex h-[60px] items-center justify-between gap-3 bg-media-content-scrim px-4 backdrop-blur-md";

const ICON_BUTTON =
  "flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-media-scrim/60 p-0 text-media no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

export function ReviewFeedMobileTopbar() {
  const { t } = useTranslation();
  const router = useRouter();
  const userId = useUserId();
  const redirectToAuth = useRedirectToAuth();

  return (
    <div data-slot={"review-feed-mobile-topbar"} className={TOPBAR_ROW}>
      <div className={"flex min-w-0 items-center gap-2"}>
        <button
          type={"button"}
          aria-label={t("actions.goBack")}
          className={ICON_BUTTON}
          onClick={() => router.back()}
        >
          <IconArrowLeft size={18} aria-hidden />
        </button>
        <p
          className={
            "m-0 min-w-0 truncate text-[20px] font-semibold leading-[1.4] text-media"
          }
        >
          {t("reviews.feed.title")}
        </p>
      </div>
      <div className={"flex shrink-0 items-center gap-2"}>
        <Link
          href={"/search"}
          aria-label={t("common.search")}
          className={ICON_BUTTON}
        >
          <IconSearch size={18} aria-hidden />
        </Link>
        {userId ? (
          <Link
            href={`/library/${userId}`}
            aria-label={t("reviews.feed.hero.writeReview")}
            className={ICON_BUTTON}
          >
            <IconPencil size={18} aria-hidden />
          </Link>
        ) : (
          <button
            type={"button"}
            aria-label={t("reviews.feed.hero.writeReview")}
            className={ICON_BUTTON}
            onClick={() => void redirectToAuth()}
          >
            <IconPencil size={18} aria-hidden />
          </button>
        )}
      </div>
    </div>
  );
}
