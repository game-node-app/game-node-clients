import { type ReactNode, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { CollectionsEntriesService } from "@repo/wrapper/server";
import { IconCheck, IconPlus } from "@tabler/icons-react";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { useOwnEntriesForGames } from "#@/components/library/hooks/useOwnEntriesForGames";
import { useLibrarySummary } from "#@/components/library/hooks/useLibrarySummary";
import { invalidateLibraryContentQueries } from "#@/components/library/util/invalidateLibraryContentQueries";
import { useGamesCatalogue } from "#@/components/onboarding/games/useGamesCatalogue";
import { useSaveOnboardingGames } from "#@/components/onboarding/hooks/useSaveOnboardingGames";
import { useOnboardingStores } from "#@/components/onboarding/stores/useOnboardingStores";
import type { OnboardingGameInput } from "#@/components/onboarding/types";
import { useOpenGameSearch } from "#@/context";
import { cn, createErrorNotification } from "#@/util";
import { V5_WIDE_LIMITS, useV5WideTier } from "../shared";
import { V5HeroAction } from "../visitor/V5HeroAction";
import { useVisitorHeroFocus } from "../visitor/visitorHeroFocus";
import heroClasses from "../visitor/visitor.module.css";
import { firstVisitProgress } from "./firstVisitProgress";

interface Props {
  layout: "web" | "mobile";
  /** Inline search rendered under the row (web, same as the signed-in hero). */
  search?: ReactNode;
  /** While searching, the hero collapses to only the search field. */
  searchActive?: boolean;
}

/**
 * "Comece sua estante": the hero of the first visit (signed in, fewer than 5
 * games on the shelf). The visitor marks games right here — each tap saves a
 * `finished` entry through `POST /onboarding/games` — or goes to the importer.
 * The counter reads the whole shelf, so imported games count too.
 */
export function HomeV5FirstVisitHero({
  layout,
  search,
  searchActive = false,
}: Props) {
  const { t } = useTranslation();
  const mobile = layout === "mobile";
  const wideTier = useV5WideTier();
  const maxCovers = mobile
    ? V5_WIDE_LIMITS.base.firstVisitCovers
    : V5_WIDE_LIMITS[wideTier].firstVisitCovers;
  const queryClient = useQueryClient();
  const userId = useUserId();
  const { backdrop } = useVisitorHeroFocus();
  const catalogue = useGamesCatalogue("", null);
  const gameIds = catalogue.items.map((item) => item.id);
  const ownEntries = useOwnEntriesForGames(gameIds, { enabled: !!userId });
  const library = useLibrarySummary({ ownerId: userId, enabled: !!userId });
  const { isSyncing } = useOnboardingStores();
  const openGameSearch = useOpenGameSearch();
  const saveGames = useSaveOnboardingGames();
  // Games this hero created: only these can be undone with the ✓ tap.
  const [addedIds, setAddedIds] = useState<number[]>([]);
  const [busyId, setBusyId] = useState<number | null>(null);

  const progress = firstVisitProgress(library.data?.total);
  // Already-shelved games show ✓ in the row, interleaved with the "+" tiles
  // like Figma M3: marked, unmarked, marked, unmarked…
  const isMarked = (gameId: number) =>
    addedIds.includes(gameId) || ownEntries.entriesByGameId.has(gameId);
  const markedItems = catalogue.items
    .filter((item) => isMarked(item.id))
    .slice(0, maxCovers);
  const unmarkedItems = catalogue.items.filter((item) => !isMarked(item.id));
  const covers: OnboardingGameInput[] = [];
  for (
    let markedIndex = 0, unmarkedIndex = 0;
    covers.length < maxCovers &&
    (markedIndex < markedItems.length || unmarkedIndex < unmarkedItems.length);

  ) {
    const takeMarked =
      markedIndex < markedItems.length &&
      (covers.length % 2 === 0 || unmarkedIndex >= unmarkedItems.length);
    if (takeMarked) covers.push(markedItems[markedIndex++]);
    else covers.push(unmarkedItems[unmarkedIndex++]);
  }

  const addGame = async (item: OnboardingGameInput) => {
    if (busyId != null) return;
    setBusyId(item.id);
    try {
      const result = await saveGames.mutateAsync([
        {
          gameId: item.id,
          name: item.name,
          coverUrl: item.coverUrl ?? null,
          heroUrl: item.heroUrl ?? null,
          genres: item.genres ?? [],
          status: "finished",
          isFavorite: false,
        },
      ]);
      if (result.createdGameIds.includes(item.id)) {
        setAddedIds((current) =>
          current.includes(item.id) ? current : [...current, item.id],
        );
      }
    } catch {
      // `useSaveOnboardingGames` already reports the failure.
    } finally {
      setBusyId(null);
    }
  };

  const undoGame = async (gameId: number) => {
    if (busyId != null || !addedIds.includes(gameId)) return;
    setBusyId(gameId);
    try {
      const entry =
        await CollectionsEntriesService.collectionsEntriesControllerFindOwnEntryByGameIdV1(
          gameId,
        );
      if (entry?.id) {
        await CollectionsEntriesService.collectionsEntriesControllerDeleteOwnEntryV1(
          entry.id,
        );
      }
      setAddedIds((current) => current.filter((id) => id !== gameId));
      await invalidateLibraryContentQueries(queryClient);
    } catch (error) {
      createErrorNotification(error as Error);
    } finally {
      setBusyId(null);
    }
  };

  const importButton = isSyncing ? (
    <V5HeroAction
      variant={"primary"}
      disabled
      fullWidth={mobile}
      className={mobile ? "min-w-0 flex-1" : undefined}
    >
      <Loader size={16} color={"var(--gn-brand-filled-text)"} />
      {t("home.v5.firstVisit.importing")}
    </V5HeroAction>
  ) : (
    <V5HeroAction
      variant={"primary"}
      href={"/importer"}
      fullWidth={mobile}
      className={mobile ? "min-w-0 flex-1" : undefined}
    >
      {t("home.v5.firstVisit.import")}
    </V5HeroAction>
  );

  const isLoading = catalogue.isLoading || ownEntries.isLoading;
  const isError = catalogue.isError || ownEntries.isError;
  // Large and wider web covers fill cells capped at 138px: a full row ends at
  // the content's right edge and a short one stays packed at the start. Base
  // and mobile keep their fixed cover frames; skeletons share these classes.
  const wideRow = !mobile && wideTier !== "base";
  const cellClass = cn(
    mobile ? "shrink-0" : "min-w-0 flex-1",
    wideRow && "max-w-[138px]",
  );
  const coverSizeClass = mobile
    ? "h-[144px] w-[108px]"
    : wideRow
      ? "aspect-[116/157] w-full"
      : "aspect-[116/157] w-[116px] max-w-full";

  const coversRow = (
    <div
      data-v5-first-visit-covers
      className={cn(
        mobile ? "flex gap-2.5 overflow-x-auto pb-1" : "flex gap-3",
      )}
    >
      {isLoading
        ? Array.from({ length: maxCovers }, (_, index) => (
            <div key={index} className={cellClass}>
              <div
                className={cn(
                  "animate-pulse rounded-lg bg-paper-3",
                  coverSizeClass,
                )}
              />
            </div>
          ))
        : !isError &&
          covers.map((item) => {
            const marked = isMarked(item.id);
            // Only games marked here can be undone; imported/shelved ones stay checked.
            const removable = addedIds.includes(item.id);
            const busy = busyId === item.id;
            const coverUrl = item.coverUrl ?? item.heroUrl ?? undefined;

            return (
              <div key={item.id} className={cellClass}>
                <button
                  type={"button"}
                  aria-label={t(
                    marked && removable
                      ? "home.v5.firstVisit.removeGame"
                      : marked
                        ? "home.v5.firstVisit.markedGame"
                        : "home.v5.firstVisit.addGame",
                    { name: item.name },
                  )}
                  aria-pressed={marked}
                  disabled={busyId != null || (marked && !removable)}
                  onClick={() =>
                    marked ? void undoGame(item.id) : void addGame(item)
                  }
                  className={cn(
                    "relative block cursor-pointer overflow-hidden rounded-lg border-solid p-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus/60 disabled:cursor-default disabled:opacity-70",
                    coverSizeClass,
                    marked
                      ? "border-2 border-status-success-text"
                      : "border border-line",
                    marked && !removable && "disabled:opacity-100",
                  )}
                >
                  {coverUrl ? (
                    <img
                      src={coverUrl}
                      alt={""}
                      loading={"lazy"}
                      className={
                        "absolute inset-0 size-full bg-paper-3 object-cover"
                      }
                    />
                  ) : (
                    <span
                      className={"absolute inset-0 bg-paper-3"}
                      aria-hidden
                    />
                  )}
                  <span
                    className={cn(
                      "absolute flex items-center justify-center rounded-full",
                      mobile
                        ? "right-1.5 bottom-1.5 size-9"
                        : "right-2 bottom-2 size-[34px]",
                      marked
                        ? "bg-status-success-text text-on-brand"
                        : "border border-media-muted/50 bg-media-scrim/80 text-media",
                    )}
                  >
                    {busy ? (
                      <Loader size={16} />
                    ) : marked ? (
                      <IconCheck size={18} aria-hidden />
                    ) : (
                      <IconPlus size={18} aria-hidden />
                    )}
                  </span>
                </button>
              </div>
            );
          })}
    </div>
  );

  const heading = (
    <div className={cn("flex w-full flex-col", mobile ? "gap-1" : "gap-1.5")}>
      {!mobile && (
        <span className={"text-[14px] font-medium leading-[1.4] text-media/85"}>
          {t("home.v5.firstVisit.eyebrow")}
        </span>
      )}
      <h1
        className={cn(
          "m-0 w-full text-balance font-extrabold text-media",
          mobile ? "text-[28px] leading-[1.16]" : "text-[48px] leading-[1.12]",
        )}
      >
        {t("home.v5.firstVisit.title")}
      </h1>
      <p
        className={cn(
          "m-0 w-full leading-[1.4] text-media/90",
          mobile ? "text-[15px]" : "text-[14px]",
        )}
      >
        {mobile
          ? t("home.v5.firstVisit.descriptionShort")
          : t("home.v5.firstVisit.description")}
      </p>
    </div>
  );

  const actions = (
    <div className={cn("flex w-full items-center", mobile ? "gap-2" : "gap-0")}>
      {importButton}
      {mobile && openGameSearch && (
        <V5HeroAction variant={"neutral"} onClick={openGameSearch}>
          {t("home.v5.firstVisit.search")}
        </V5HeroAction>
      )}
    </div>
  );

  const shelf = (
    <div className={cn("flex w-full flex-col", mobile ? "gap-3.5" : "gap-3")}>
      <div
        className={cn(
          "flex w-full items-center",
          mobile ? "gap-1.5" : "gap-3.5",
        )}
      >
        <span
          className={cn(
            "font-semibold leading-[1.4] text-media whitespace-nowrap",
            mobile ? "text-[13px]" : "text-[14px]",
          )}
        >
          {t(
            mobile
              ? "home.v5.firstVisit.progressShort"
              : "home.v5.firstVisit.progress",
            { count: progress.marked },
          )}
        </span>
        <div
          role={"progressbar"}
          aria-valuemin={0}
          aria-valuemax={progress.total}
          aria-valuenow={progress.marked}
          aria-label={t("home.v5.firstVisit.progressLabel")}
          className={"flex items-center gap-1.5"}
        >
          {progress.segments.map((filled, index) => (
            <span
              key={index}
              aria-hidden
              className={cn(
                "block h-[5px] rounded-[3px]",
                mobile ? "w-10" : "w-11",
                filled ? "bg-brand-5" : "bg-media/[0.22]",
              )}
            />
          ))}
        </div>
      </div>
      {coversRow}
    </div>
  );

  const content = (
    <div
      className={cn(
        "flex flex-col items-start",
        mobile ? "w-full gap-3.5" : "gap-5",
      )}
    >
      {heading}
      {/* Mobile puts the buttons after the covers, where the thumb ends the block. */}
      {mobile ? (
        <>
          {shelf}
          {actions}
        </>
      ) : (
        <>
          {actions}
          {shelf}
        </>
      )}
    </div>
  );

  return (
    <section
      data-v5-first-visit-hero
      data-search-active={searchActive || undefined}
      className={cn(heroClasses.hero, "w-full")}
    >
      {!searchActive && (
        <div className={heroClasses.media} aria-hidden>
          {backdrop && (
            <div className={heroClasses.backdrop}>
              <img
                className={heroClasses.backdropImage}
                src={backdrop.src}
                srcSet={backdrop.srcSet}
                sizes={"100vw"}
                alt={""}
                fetchPriority={"high"}
              />
            </div>
          )}
        </div>
      )}
      <div className={"relative w-full"}>
        {!searchActive && content}
        {/* Same place in the tree while searching, so typing keeps the focus. */}
        {search && (
          <div className={cn("w-full", !searchActive && "mt-8")}>{search}</div>
        )}
      </div>
    </section>
  );
}
