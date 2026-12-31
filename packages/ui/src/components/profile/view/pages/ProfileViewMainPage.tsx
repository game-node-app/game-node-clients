import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
} from "react";
import { useMediaQuery } from "@mantine/hooks";
import { RecentActivityList } from "#@/components/activity/RecentActivityList";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { ProfileCapturesSection } from "#@/components/captures/CapturesViews";
import { CenteredLoading } from "#@/components/general/CenteredLoading";
import { sheetModalStyles } from "#@/components/general/sheetModalStyles";
import { JournalHeatmap } from "#@/components/journal/heatmap/view/JournalHeatmap";
import { useIsLibraryHidden } from "#@/components/library/hooks/useIsLibraryHidden";
import { LibraryHiddenState } from "#@/components/library/view/LibraryHiddenState";
import { useUserProfile } from "#@/components/profile/hooks/useUserProfile";
import reviewStyles from "#@/components/profile/review/ProfileReviews.module.css";
import { ProfileAchievementHighlights } from "#@/components/profile/view/ProfileAchievementHighlights";
import { ProfileFavoriteGames } from "#@/components/profile/view/ProfileFavoriteGames";
import { ProfileFooter } from "#@/components/profile/view/ProfileFooter";
import { ProfileViewMainLayout } from "#@/components/profile/view/pages/ProfileViewMainLayout";
import { buildPresenterComponent } from "#@/context";
import type { ProfileTab } from "#@/components/profile/view/ProfileViewContent";
import { ContextualReviewItem } from "#@/components/review/feed/ContextualReviewItem";
import {
  formatFeedNumber,
  getFeedLocale,
} from "#@/components/review/feed/feedModel";
import { ReviewCommentsSheet } from "#@/components/review/feed/ReviewCommentsSheet";
import { ReviewFeedState } from "#@/components/review/feed/ReviewFeedState";
import { ReviewFocusPanel } from "#@/components/review/feed/ReviewFocusPanel";
import type { useProfileReviewsFeed } from "#@/components/review/feed/useProfileReviewsFeed";
import { Modal, PROJECT_CONTEXT, useRouter } from "#@/util";
import {
  REVIEW_EDITOR_MODAL_CLASS_NAMES,
  REVIEW_EDITOR_MODAL_STYLES,
} from "../../../game/info/review/editor/reviewEditorModalConfig";
import type { ReviewFeedItemDto } from "@repo/wrapper/server";
import { Group, Stack, Tabs, UnstyledButton } from "@mantine/core";
import { useTranslation } from "@repo/locales";

interface Props {
  userId: string;
  reviewsFeed: ReturnType<typeof useProfileReviewsFeed>;
  totalReviews: number;
  onNavigate: (tab: ProfileTab) => void;
}

const TEXT_LINK =
  "self-start text-sm text-[var(--profile-accent-text,var(--mantine-color-brand-filled))] hover:underline";
const TAB_STYLE =
  "border-b-2 border-transparent px-1 py-2 text-sm text-dimmed data-[active]:border-[var(--profile-accent,var(--mantine-color-brand-filled))] data-[active]:font-semibold data-[active]:text-foreground";

const ProfileMainLayoutPresenter = buildPresenterComponent(
  "ProfileViewMainLayout",
  (props) => <ProfileViewMainLayout {...props} />,
);

const GameInfoReviewEditorView = lazy(() =>
  import("../../../game/info/review/editor/GameInfoReviewEditorView").then(
    (module) => ({ default: module.GameInfoReviewEditorView }),
  ),
);

const ProfileViewMainPage = ({
  userId,
  reviewsFeed,
  totalReviews,
  onNavigate,
}: Props) => {
  const { t, i18n } = useTranslation();
  const language = i18n.resolvedLanguage || i18n.language || "en";
  const locale = getFeedLocale(language);
  const { data: profile } = useUserProfile(userId);
  const { isHidden } = useIsLibraryHidden(userId, profile);
  const ownUserId = useUserId();
  const router = useRouter();
  const isCompactViewport = useMediaQuery("(max-width: 767px)", false);
  const isMobileLayout =
    isCompactViewport || PROJECT_CONTEXT?.client === "mobile";
  const isOwnProfile = ownUserId === userId;
  const username = profile?.username ?? "";
  const items = reviewsFeed.items;
  const isLoading = reviewsFeed.isLoading;
  const isError = reviewsFeed.isError;

  const [selectedReviewId, setSelectedReviewId] = useState<string | null>(null);
  const [commentsReview, setCommentsReview] =
    useState<ReviewFeedItemDto | null>(null);
  const [editingTarget, setEditingTarget] = useState<{
    gameId: number;
    session: number;
  } | null>(null);
  const editorSessionRef = useRef(0);
  const [pendingMobileHref, setPendingMobileHref] = useState<string | null>(
    null,
  );
  const mobileFocusItem = selectedReviewId
    ? (items.find((item) => item.id === selectedReviewId) ?? null)
    : null;

  useEffect(() => {
    if (!selectedReviewId) return;
    if (items.some((item) => item.id === selectedReviewId)) return;
    // oxlint-disable-next-line react/set-state-in-effect -- the selected review left the active feed
    setSelectedReviewId(null);
  }, [items, selectedReviewId]);

  useEffect(() => {
    if (isMobileLayout) return;
    // oxlint-disable-next-line react/set-state-in-effect -- the compact sheets unmount on wider layouts
    setSelectedReviewId(null);
    // oxlint-disable-next-line react/set-state-in-effect -- the compact sheets unmount on wider layouts
    setCommentsReview(null);
    // oxlint-disable-next-line react/set-state-in-effect -- cancel navigation tied to the removed sheet
    setPendingMobileHref(null);
  }, [isMobileLayout]);

  const handleMobileLinkClick = (
    href: string,
    event: ReactMouseEvent<HTMLAnchorElement>,
  ) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.altKey ||
      event.shiftKey
    ) {
      return;
    }
    event.preventDefault();
    setPendingMobileHref(href);
    setSelectedReviewId(null);
  };

  const closeMobileSheet = useCallback(() => {
    setSelectedReviewId(null);
  }, []);

  const handleMobileSheetDismissed = useCallback(() => {
    if (!pendingMobileHref) return;
    const href = pendingMobileHref;
    setPendingMobileHref(null);
    void router.push(href);
  }, [pendingMobileHref, router]);

  const openEditor = (gameId: number) => {
    editorSessionRef.current += 1;
    setEditingTarget({
      gameId,
      session: editorSessionRef.current,
    });
  };

  const closeEditor = (session?: number | null) => {
    if (session != null && session !== editorSessionRef.current) return;
    editorSessionRef.current += 1;
    setEditingTarget(null);
  };

  const showEmptyState =
    !isLoading && !isError && totalReviews === 0 && items.length === 0;
  const showReviews = !isLoading && !isError && !showEmptyState;

  return (
    <Stack gap="xl" className="min-w-0">
      <ProfileMainLayoutPresenter
        notice={isHidden && <LibraryHiddenState profile={profile} />}
        favorites={!isHidden && <ProfileFavoriteGames userId={userId} />}
        // Captures carry their own per-capture visibility, so the showcase is
        // shown even when the library is hidden.
        captures={
          <ProfileCapturesSection
            userId={userId}
            onViewAll={() => onNavigate("captures")}
          />
        }
        journal={
          !isHidden && (
            <Stack gap="xs">
              <JournalHeatmap userId={userId} />
              <Group gap="md" justify="flex-end">
                <UnstyledButton
                  className={TEXT_LINK}
                  onClick={() => onNavigate("journal")}
                >
                  {t("profile.tabs.journal")}
                </UnstyledButton>
                <UnstyledButton
                  className={TEXT_LINK}
                  onClick={() => onNavigate("stats")}
                >
                  {t("profile.labels.stats")}
                </UnstyledButton>
              </Group>
            </Stack>
          )
        }
        highlights={
          <Tabs
            key={String(isHidden)}
            defaultValue="reviews"
            keepMounted={false}
            unstyled
            className="min-w-0"
          >
            <Tabs.List
              aria-label={t("profile.overview.highlights")}
              className="mb-4 flex flex-wrap gap-5"
            >
              <Tabs.Tab value="reviews" className={TAB_STYLE}>
                <span className="inline-flex items-baseline gap-1.5">
                  {t("profile.tabs.reviews")}
                  {totalReviews > 0 && (
                    <span className="text-xs font-medium tabular-nums text-subtle">
                      {formatFeedNumber(totalReviews, locale)}
                    </span>
                  )}
                </span>
              </Tabs.Tab>
              {!isHidden && (
                <Tabs.Tab value="activity" className={TAB_STYLE}>
                  {t("profile.overview.activity")}
                </Tabs.Tab>
              )}
            </Tabs.List>
            <Tabs.Panel value="reviews">
              <Stack gap="md">
                {isLoading && <CenteredLoading />}
                {!isLoading && isError && (
                  <ReviewFeedState
                    title={t("reviews.feed.empty.errorTitle")}
                    body={t("reviews.feed.empty.errorBody")}
                    action={{
                      label: t("reviews.feed.empty.errorAction"),
                      variant: "neutral",
                      onClick: () => void reviewsFeed.refetch(),
                    }}
                  />
                )}
                {showEmptyState && (
                  <ReviewFeedState
                    title={
                      isOwnProfile
                        ? t("reviews.profile.emptyOwnTitle")
                        : t("reviews.profile.emptyTitle", { username })
                    }
                    body={t("reviews.profile.emptyBody")}
                  />
                )}
                {showReviews && (
                  <>
                    {items.length === 0 && totalReviews > 0 && (
                      <p
                        className="text-sm text-subtle"
                        data-slot="profile-overview-no-text"
                      >
                        {t("reviews.profile.overviewNoText")}
                      </p>
                    )}
                    {items.length > 0 && (
                      <div className="flex flex-col divide-y divide-line">
                        {items.map((item) => (
                          <div
                            key={item.id}
                            className="py-5 md:py-7 first:pt-0 last:pb-0"
                          >
                            <ContextualReviewItem
                              item={item}
                              context={"profile"}
                              layout={isMobileLayout ? "mobile" : "web"}
                              onOpenGameSheet={
                                isMobileLayout
                                  ? (selected) =>
                                      setSelectedReviewId(selected.id)
                                  : undefined
                              }
                              onOpenCommentsSheet={
                                isMobileLayout ? setCommentsReview : undefined
                              }
                              onEditStart={
                                isOwnProfile
                                  ? () => openEditor(item.gameId)
                                  : undefined
                              }
                            />
                          </div>
                        ))}
                      </div>
                    )}
                    <UnstyledButton
                      className={TEXT_LINK}
                      onClick={() => onNavigate("reviews")}
                    >
                      {totalReviews > 0
                        ? t("reviews.profile.overviewViewAll", {
                            count: totalReviews,
                          })
                        : t("profile.overview.allReviews")}
                    </UnstyledButton>
                  </>
                )}
              </Stack>
            </Tabs.Panel>
            {!isHidden && (
              <Tabs.Panel value="activity">
                <RecentActivityList
                  userId={userId}
                  withUserAvatar
                  limit={10}
                  variant="card"
                />
              </Tabs.Panel>
            )}
          </Tabs>
        }
        achievements={
          <ProfileAchievementHighlights
            userId={userId}
            showGameAchievements={!isHidden}
            onGameAchievements={() => onNavigate("achievements")}
            onFeats={() => onNavigate("feats")}
          />
        }
        footer={profile && <ProfileFooter profile={profile} />}
      />

      {isMobileLayout && (
        <>
          <Modal
            opened={mobileFocusItem != null}
            onClose={closeMobileSheet}
            onDismissed={handleMobileSheetDismissed}
            withCloseButton={false}
            padding={0}
            breakpoints={[0.9, 1]}
            initialBreakpoint={0.9}
            expandToScroll
            styles={sheetModalStyles}
          >
            {mobileFocusItem && (
              <div className={reviewStyles.mobileSheet}>
                <ReviewFocusPanel
                  item={mobileFocusItem}
                  layout={"mobile"}
                  preferredPlatformIds={
                    reviewsFeed.viewer?.preferredPlatformIds
                  }
                  showOtherReviews={false}
                  isOwnProfile={isOwnProfile}
                  onLinkClick={handleMobileLinkClick}
                />
              </div>
            )}
          </Modal>
          <ReviewCommentsSheet
            opened={commentsReview != null}
            onClose={() => setCommentsReview(null)}
            reviewId={commentsReview?.id ?? ""}
            review={commentsReview}
            context={"profile"}
          />
        </>
      )}

      <Modal
        opened={editingTarget != null}
        onClose={() => closeEditor(editingTarget?.session)}
        withCloseButton={false}
        padding={0}
        styles={REVIEW_EDITOR_MODAL_STYLES}
        classNames={REVIEW_EDITOR_MODAL_CLASS_NAMES}
      >
        {editingTarget != null && (
          <Suspense fallback={<CenteredLoading />}>
            <GameInfoReviewEditorView
              gameId={editingTarget.gameId}
              editMode
              onCancel={() => closeEditor(editingTarget.session)}
              onSaved={() => closeEditor(editingTarget.session)}
            />
          </Suspense>
        )}
      </Modal>
    </Stack>
  );
};

export { ProfileViewMainPage };
