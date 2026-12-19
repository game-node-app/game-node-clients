import { useHideTabBar } from "@/components/general/TabBarVisibilityContext";
import { Haptics, ImpactStyle, NotificationType } from "@capacitor/haptics";
import {
  IonContent,
  IonFooter,
  IonHeader,
  IonPage,
  IonRefresher,
  IonRefresherContent,
  useIonViewDidEnter,
  useIonViewWillLeave,
} from "@ionic/react";
import { Menu } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import {
  cn,
  formatRelativeTime,
  getServerStoredIcon,
  PreferencesConnectionModal,
  useImporterController,
  useOpenExternalUrl,
  useRouter,
  type ImporterOrderBy,
  type ImporterScreenProps,
  type ImporterStartMode,
} from "@repo/ui";
import type { UserConnectionDto } from "@repo/wrapper/server";
import { useQueryClient } from "@tanstack/react-query";
import {
  IconArrowsSort,
  IconChevronLeft,
  IconSearch,
  IconX,
} from "@tabler/icons-react";
import {
  useEffect,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
} from "react";
import { MobileImporterOptionsSheet } from "./MobileImporterOptionsSheet";
import { MobileImporterVirtualizedList } from "./MobileImporterVirtualizedList";
import {
  MobileImporterAllImported,
  MobileImporterErrorState,
  MobileImporterInlineError,
  MobileImporterPrivateLibrary,
  MobileImporterSkeletonList,
} from "./MobileImporterStates";
import {
  MobileImporterActionBar,
  MobileImporterProgressBar,
  MobileImporterResultBar,
} from "./MobileImporterBars";

/**
 * Capacitor's Haptics plugin is a silent no-op on web. The try/catch covers
 * environments (jsdom) where the plugin is not registered at all.
 */
function lightHaptic() {
  try {
    void Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
  } catch {
    // No haptics support in this environment.
  }
}

function successHaptic() {
  try {
    void Haptics.notification({ type: NotificationType.Success }).catch(
      () => {},
    );
  } catch {
    // No haptics support in this environment.
  }
}

interface Props extends ImporterScreenProps {
  /** Pull-to-refresh element rendered inside the screen's IonContent. */
  refresher?: ReactNode;
}

/**
 * Redesigned mobile game importer (Figma M0–M7). The bottom bars replace the
 * app tab bar through `useHideTabBar`; the screen itself is a plain IonPage
 * with a custom 56px top bar so the Figma header measurements hold.
 */
export function MobileImporterScreen({ source, refresher }: Props) {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const contentRef = useRef<ComponentRef<typeof IonContent> | null>(null);

  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(0);
  const [isViewActive, setIsViewActive] = useState(false);
  const [sheet, setSheet] = useState<{
    mode: ImporterStartMode;
    count: number;
  } | null>(null);
  const [connectionModalOpened, setConnectionModalOpened] = useState(false);

  const {
    normalizedSource,
    sourceName,
    privacyUrl,
    userId,
    connection,
    entriesQuery,
    items,
    summary,
    activeOrderBy,
    setOrderBy,
    searchInput,
    setSearchInput,
    screenState,
    queueErrorKind,
    retryQueue,
    isRetryingQueue,
    phase,
    progress,
    initialStatus,
    setInitialStatus,
    selectedCollectionIds,
    setSelectedCollectionIds,
    selectedCount,
    selectAllState,
    isSelected,
    getRowState,
    toggleGame,
    toggleSelectAll,
    clearSelection,
    startImport,
    requestStopImport,
    continueImporting,
    ignoreSelected,
    isIgnoring,
  } = useImporterController({
    source,
    onHapticLight: lightHaptic,
    onHapticSuccess: successHaptic,
  });

  const selectionMode = phase === "browsing" && selectedCount > 0;
  const importing = phase === "importing";
  const result = phase === "result";
  const showBottomBar = selectionMode || importing || result;

  const openExternalUrl = useOpenExternalUrl();

  useIonViewDidEnter(() => setIsViewActive(true));
  useIonViewWillLeave(() => setIsViewActive(false));

  // Only hide the tab bar while this page is the active view: a cached page
  // that still shows a result bar must not hide it on another tab.
  useHideTabBar(showBottomBar && isViewActive);

  // IonContent mounts its scroll element after layout; measure the viewport
  // once it exists and again whenever the screen state changes (the skeleton
  // is replaced by the real list at the same spot).
  useEffect(() => {
    let cancelled = false;

    async function measureViewport() {
      try {
        const element = contentRef.current as unknown as {
          getScrollElement?: () => Promise<HTMLElement | null>;
        } | null;
        const scrollElement = await element?.getScrollElement?.();
        if (!cancelled && scrollElement) {
          setViewportHeight(scrollElement.clientHeight);
        }
      } catch {
        // jsdom has no Ionic scroll element; the list falls back to 720px.
      }
    }

    void measureViewport();
    window.addEventListener("resize", measureViewport);

    return () => {
      cancelled = true;
      window.removeEventListener("resize", measureViewport);
    };
  }, [screenState, showBottomBar]);

  const showControls =
    screenState === "loading" ||
    screenState === "ready" ||
    screenState === "error";
  const showListHeader = screenState === "ready";
  const showImportAllAction =
    screenState === "ready" && phase === "browsing" && !selectionMode;

  const sortOptions: Array<{ value: ImporterOrderBy; label: string }> = [
    { value: "playtime", label: t("importer.redesign.toolbar.sortPlaytime") },
    {
      value: "lastPlayed",
      label: t("importer.redesign.toolbar.sortLastPlayed"),
    },
    { value: "name", label: t("importer.redesign.toolbar.sortName") },
  ];

  const lastSyncedRelative = connection?.lastSyncedAt
    ? formatRelativeTime(connection.lastSyncedAt, i18n.language)
    : null;

  const sourceSecondaryLine =
    screenState === "private"
      ? t("importer.redesign.sourcePrivate", { source: sourceName })
      : lastSyncedRelative
        ? t("importer.redesign.sourceSynced", {
            source: sourceName,
            time: lastSyncedRelative,
          })
        : sourceName;

  function openSheet(mode: ImporterStartMode, count: number) {
    setSheet({ mode, count });
  }

  function handleSheetConfirm(
    status: typeof initialStatus,
    collectionIds: string[],
  ) {
    if (!sheet) return;

    const mode = sheet.mode;
    setSheet(null);
    setInitialStatus(status);
    setSelectedCollectionIds(collectionIds);
    void startImport({
      mode,
      statusOverride: status,
      collectionIdsOverride: collectionIds,
    });
  }

  const shownCount = selectedCount;

  return (
    <IonPage>
      <IonHeader className="ion-no-border">
        <div
          className="shrink-0 bg-nav-canvas"
          style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}
        >
          {selectionMode ? (
            <div className="flex h-[56px] items-center gap-1 pl-1 pr-2">
              <button
                type="button"
                onClick={clearSelection}
                aria-label={t("actions.close")}
                className="flex size-10 shrink-0 items-center justify-center"
              >
                <IconX size={22} className="text-chalk" />
              </button>
              <span className="min-w-0 flex-1 truncate text-[18px] font-semibold text-chalk">
                {t("importer.redesign.mobileSelection.selectedCount", {
                  count: selectedCount,
                })}
              </span>
              <button
                type="button"
                onClick={toggleSelectAll}
                className="h-10 shrink-0 px-2 text-[14px] font-medium text-brand"
              >
                {selectAllState === "checked"
                  ? t("importer.redesign.toolbar.deselectAll")
                  : t("importer.redesign.toolbar.selectAll")}
              </button>
            </div>
          ) : (
            <div className="flex h-[56px] items-center gap-1 pl-1 pr-2">
              <button
                type="button"
                onClick={() => router.back()}
                aria-label={t("actions.goBack")}
                className="flex size-10 shrink-0 items-center justify-center"
              >
                <IconChevronLeft size={24} className="text-chalk" />
              </button>
              <span className="min-w-0 flex-1 truncate text-[18px] font-semibold text-chalk">
                {t("importer.redesign.mobileTitle", { source: sourceName })}
              </span>
              {showImportAllAction && summary.availableCount > 0 ? (
                <button
                  type="button"
                  onClick={() => openSheet("all", summary.availableCount)}
                  className="h-10 shrink-0 px-2 text-[14px] font-medium text-brand"
                >
                  {t("importer.redesign.footer.importAll")}
                </button>
              ) : null}
            </div>
          )}
        </div>
      </IonHeader>

      <IonContent
        ref={contentRef}
        scrollEvents
        onIonScroll={(event) => setScrollTop(event.detail.scrollTop)}
      >
        {refresher}
        <div className="flex min-h-full flex-col bg-nav-canvas pb-8">
          <div className="flex items-center gap-3 px-4 pb-3 pt-1">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-[8px] bg-panel-raised">
              <img
                src={getServerStoredIcon(source)}
                alt={sourceName}
                className="size-5"
              />
            </span>
            <span className="flex min-w-0 flex-col gap-[2px]">
              <span className="truncate text-[14px] font-medium leading-[19px] text-chalk">
                {connection?.sourceUsername || sourceName}
              </span>
              <span className="truncate text-[12px] leading-[16px] text-dimmed-1">
                {sourceSecondaryLine}
              </span>
            </span>
          </div>

          {showControls ? (
            <div className="flex items-center gap-2 px-4 pb-3">
              <div className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-[8px] border border-solid border-line px-3">
                <IconSearch size={16} className="shrink-0 text-dimmed-1" />
                <input
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  aria-label={t("common.search")}
                  placeholder={t(
                    "importer.redesign.toolbar.searchMobilePlaceholder",
                    { source: sourceName },
                  )}
                  className="min-w-0 flex-1 border-0 bg-transparent text-[14px] text-chalk outline-none placeholder:text-dimmed-1"
                />
              </div>
              <Menu position="bottom-end" withinPortal>
                <Menu.Target>
                  <button
                    type="button"
                    aria-label={t("importer.redesign.toolbar.sortLabel")}
                    className="flex size-10 shrink-0 items-center justify-center rounded-[8px] border border-solid border-line"
                  >
                    <IconArrowsSort size={18} className="text-chalk" />
                  </button>
                </Menu.Target>
                <Menu.Dropdown>
                  {sortOptions.map((option) => (
                    <Menu.Item
                      key={option.value}
                      onClick={() => setOrderBy(option.value)}
                      fw={option.value === activeOrderBy ? 600 : undefined}
                      c={
                        option.value === activeOrderBy
                          ? "var(--gn-brand)"
                          : undefined
                      }
                    >
                      {option.label}
                    </Menu.Item>
                  ))}
                </Menu.Dropdown>
              </Menu>
            </div>
          ) : null}

          {showListHeader ? (
            <div className="flex items-center px-4 pb-1">
              <span className="flex-1 text-[12px] leading-[16px] text-dimmed-1">
                {t("importer.redesign.summary.mobileLine", {
                  available: summary.availableCount,
                  inLibrary: summary.inLibraryCount,
                })}
              </span>
              {phase === "browsing" &&
              selectedCount === 0 &&
              summary.availableCount > 0 ? (
                <button
                  type="button"
                  onClick={toggleSelectAll}
                  className="text-[13px] font-medium text-brand"
                >
                  {t("importer.redesign.toolbar.selectAll")}
                </button>
              ) : null}
            </div>
          ) : null}

          <div className={cn("flex-1", showListHeader && "px-2")}>
            {screenState === "loading" ? (
              <MobileImporterSkeletonList />
            ) : screenState === "private" ? (
              <MobileImporterPrivateLibrary
                source={source}
                sourceName={sourceName}
                privacyUrl={privacyUrl}
                isRetrying={isRetryingQueue}
                onRetry={() => {
                  void retryQueue();
                }}
              />
            ) : screenState === "allImported" ? (
              <MobileImporterAllImported
                totalFound={summary.totalFound}
                username={connection?.sourceUsername}
                sourceName={sourceName}
                onViewLibrary={() => {
                  // The library tab root is `/library`; adding the current
                  // tab prefix would point to a non-existent nested route.
                  void router.push("/library", { absolute: true });
                }}
              />
            ) : screenState === "ready" ? (
              <>
                {entriesQuery.isError ? (
                  <MobileImporterInlineError
                    sourceName={sourceName}
                    errorKind={queueErrorKind}
                    isRetrying={isRetryingQueue}
                    onRetry={() => {
                      void retryQueue();
                    }}
                    onReconnect={() => setConnectionModalOpened(true)}
                  />
                ) : null}
                {items.length > 0 ? (
                  <MobileImporterVirtualizedList
                    items={items}
                    scrollTop={scrollTop}
                    viewportHeight={viewportHeight}
                    hasNextPage={entriesQuery.hasNextPage}
                    isFetchingNextPage={entriesQuery.isFetchingNextPage}
                    onLoadMore={() => {
                      void entriesQuery.fetchNextPage();
                    }}
                    onToggleGame={toggleGame}
                    isSelected={isSelected}
                    getRowState={getRowState}
                  />
                ) : (
                  <p className="px-4 py-8 text-center text-[14px] leading-[20px] text-subtle">
                    {t("importer.emptyStates.searchEmpty")}
                  </p>
                )}
              </>
            ) : screenState === "error" ? (
              <MobileImporterErrorState
                sourceName={sourceName}
                errorKind={queueErrorKind}
                isRetrying={isRetryingQueue}
                onRetry={() => {
                  void retryQueue();
                }}
                onReconnect={() => setConnectionModalOpened(true)}
              />
            ) : (
              <p className="px-4 py-8 text-center text-[14px] leading-[20px] text-subtle">
                {t("importer.emptyStates.error")}
              </p>
            )}
          </div>
        </div>
      </IonContent>

      {showBottomBar ? (
        <IonFooter className="ion-no-border">
          {importing && progress ? (
            <MobileImporterProgressBar
              progress={progress}
              onStop={requestStopImport}
            />
          ) : result && progress ? (
            <MobileImporterResultBar
              progress={progress}
              onRetryFailed={() => {
                void startImport({ mode: "retryFailed" });
              }}
              onContinue={continueImporting}
              onViewLibrary={() => {
                void router.push("/library", { absolute: true });
              }}
            />
          ) : (
            <MobileImporterActionBar
              selectedCount={shownCount}
              isIgnoring={isIgnoring}
              onIgnore={() => {
                void ignoreSelected();
              }}
              onImportSelected={() => openSheet("selected", selectedCount)}
            />
          )}
        </IonFooter>
      ) : null}

      {sheet ? (
        <MobileImporterOptionsSheet
          targetCount={sheet.count}
          initialStatus={initialStatus}
          selectedCollectionIds={selectedCollectionIds}
          userId={userId}
          onClose={() => setSheet(null)}
          onConfirm={(status, collectionIds) => {
            handleSheetConfirm(status, collectionIds);
          }}
        />
      ) : null}

      {connectionModalOpened ? (
        <PreferencesConnectionModal
          type={
            connection?.type ??
            (normalizedSource as unknown as UserConnectionDto.type)
          }
          opened={connectionModalOpened}
          onClose={() => setConnectionModalOpened(false)}
          onRedirect={openExternalUrl}
        />
      ) : null}
    </IonPage>
  );
}

/**
 * Route-level page: owns the pull-to-refresh invalidation and passes the
 * refresher into the screen's IonContent. Rendering goes through the Ionic
 * page so headers/footers lay out like the rest of the app.
 */
export function MobileImporterPage({ source }: ImporterScreenProps) {
  const queryClient = useQueryClient();

  return (
    <MobileImporterScreen
      source={source}
      refresher={
        <IonRefresher
          slot="fixed"
          onIonRefresh={async (event) => {
            await Promise.all([
              queryClient.invalidateQueries({
                queryKey: ["importer", "entries"],
              }),
              queryClient.invalidateQueries({
                queryKey: ["connections", "own"],
              }),
            ]);
            event.detail.complete();
          }}
        >
          <IonRefresherContent />
        </IonRefresher>
      }
    />
  );
}
