import { CenteredErrorMessage } from "#@/components/general/CenteredErrorMessage";
import { useImporterController } from "#@/components/importer/hooks/useImporterController";
import {
  getImporterStatusOptions,
  type ImporterOrderBy,
} from "#@/components/importer/util/importerFormat";
import { PreferencesConnectionModal } from "#@/components/preferences/handlers/connections/PreferencesConnectionModal";
import { cn } from "#@/util";
import type { UserConnectionDto } from "@repo/wrapper/server";
import { Select, TextInput } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { IconChevronDown, IconLoader2, IconSearch } from "@tabler/icons-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { ImporterCheckbox } from "./ImporterCheckbox";
import { ImporterSourceIcon } from "./ImporterSourceIcon";
import { ImporterWebFooter } from "./ImporterWebFooter";
import {
  ImporterWebGameRow,
  type ImporterWebRowStatus,
} from "./ImporterWebGameRow";
import {
  ImporterWebErrorState,
  ImporterWebInlineError,
  ImporterWebAllImported,
  ImporterWebLoadingSkeleton,
  ImporterWebPrivateLibrary,
} from "./ImporterWebStates";

export interface ImporterWebViewProps {
  source: string;
}

/**
 * Desktop Web importer (Figma W1–W6). All state and batching lives in
 * `useImporterController`; this view only maps it to the redesigned layout.
 */
const ImporterWebView = ({ source }: ImporterWebViewProps) => {
  const { t } = useTranslation();
  const controller = useImporterController({ source });
  const {
    screenState,
    normalizedSource,
    sourceName,
    privacyUrl,
    userId,
    connection,
    entriesQuery,
    items,
    summary,
    queueErrorKind,
    retryQueue,
    isRetryingQueue,
    activeOrderBy,
    setOrderBy,
    searchInput,
    setSearchInput,
    debouncedSearch,
    phase,
    progress,
    getRowState,
    isSelected,
    toggleGame,
    toggleSelectAll,
    selectAllState,
    selectedCount,
    initialStatus,
    setInitialStatus,
    selectedCollectionIds,
    setSelectedCollectionIds,
    isIgnoring,
    startImport,
    requestStopImport,
    continueImporting,
    ignoreSelected,
  } = controller;

  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const [connectionModalOpened, setConnectionModalOpened] = useState(false);

  const sortOptions = useMemo(() => {
    const options: Array<{ value: ImporterOrderBy; label: string }> = [];

    if (summary.hasPlaytime) {
      options.push({
        value: "playtime",
        label: t("importer.redesign.toolbar.sortPlaytime"),
      });
    }
    if (summary.hasPlaytime || summary.hasLastPlayed) {
      options.push({
        value: "lastPlayed",
        label: t("importer.redesign.toolbar.sortLastPlayed"),
      });
    }
    options.push({
      value: "name",
      label: t("importer.redesign.toolbar.sortName"),
    });

    return options;
  }, [summary.hasPlaytime, summary.hasLastPlayed, t]);

  const statusLabel =
    getImporterStatusOptions(t).find(
      (option) => option.value === (progress?.statusUsed ?? initialStatus),
    )?.label ?? "";

  const subtitle =
    screenState === "allImported"
      ? t("importer.redesign.subtitleAllImported", { source: sourceName })
      : screenState === "private"
        ? t("importer.redesign.subtitlePrivate", { source: sourceName })
        : t("importer.redesign.subtitle", { source: sourceName });

  const summaryLine = `${t("importer.redesign.summary.gamesFound", {
    count: summary.totalFound,
  })}  ·  ${t("importer.redesign.summary.inLibrary", {
    count: summary.inLibraryCount,
  })}  ·  ${t("importer.redesign.summary.available", {
    count: summary.availableCount,
  })}`;

  const connectionUsername = connection?.sourceUsername;
  const {
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    fetchNextPage,
  } = entriesQuery;

  useEffect(() => {
    if (screenState !== "ready" || isFetchNextPageError) return;

    const node = sentinelRef.current;
    if (node == null) return;
    if (!hasNextPage || isFetchingNextPage) return;
    if (typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          void fetchNextPage();
        }
      },
      { rootMargin: "160px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [
    screenState,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    fetchNextPage,
  ]);

  function getRowStatus(gameId: number, isInLibrary: boolean) {
    // Explicit session states stay visible after the post-import refetch flips
    // `isInLibrary` to true, until the user starts a fresh pass.
    switch (getRowState(gameId)) {
      case "queued":
        return "queued" as const;
      case "importing":
        return "importing" as const;
      case "imported":
        return "imported" as const;
      case "failed":
        return "failed" as const;
      default:
        return isInLibrary ? ("inLibrary" as const) : ("default" as const);
    }
  }

  const isToolbarDisabled =
    phase === "importing" || summary.availableCount === 0;

  return (
    <div className={"flex w-full flex-col gap-4 py-2"}>
      <header className={"flex flex-col gap-[6px]"}>
        <h1
          className={
            "m-0 text-[24px] font-semibold leading-tight text-foreground"
          }
        >
          {t("importer.redesign.title")}
        </h1>
        <p className={"m-0 text-[14px] text-subtle"}>{subtitle}</p>
      </header>

      {screenState !== "invalid" && (
        <div
          className={
            "flex w-full flex-wrap items-center gap-4 rounded-[8px] border border-solid border-line bg-paper-7 px-4 py-3"
          }
          data-slot="importer-web-source-strip"
        >
          <div className={"flex items-center gap-[10px]"}>
            <ImporterSourceIcon source={normalizedSource} size={20} />
            <div className={"flex flex-col gap-px"}>
              <span className={"text-[13px] font-medium text-foreground"}>
                {sourceName}
              </span>
              <span className={"text-[12px] text-dimmed-1"}>
                {connectionUsername
                  ? t("importer.redesign.sourceLibraryOf", {
                      username: connectionUsername,
                    })
                  : sourceName}
              </span>
            </div>
          </div>

          <div className={"flex-1"} />

          <span className={"text-[13px] text-subtle"}>
            {screenState === "private"
              ? connectionUsername
                ? t("importer.redesign.sourcePrivateError", {
                    username: connectionUsername,
                  })
                : t("importer.redesign.sourcePrivateErrorFallback")
              : screenState !== "loading" && screenState !== "error"
                ? summaryLine
                : null}
          </span>
        </div>
      )}

      {screenState === "loading" && <ImporterWebLoadingSkeleton />}

      {screenState === "allImported" && (
        <ImporterWebAllImported
          userId={userId}
          sourceName={sourceName}
          username={connectionUsername}
        />
      )}

      {screenState === "private" && (
        <ImporterWebPrivateLibrary
          source={source}
          sourceName={sourceName}
          username={connectionUsername}
          privacyUrl={privacyUrl}
          isRetrying={isRetryingQueue}
          onRetry={() => {
            void retryQueue();
          }}
        />
      )}

      {(screenState === "ready" || screenState === "error") && (
        <div className={"flex w-full flex-wrap items-center gap-3"}>
          <div className={"flex items-center gap-2"}>
            <ImporterCheckbox
              state={selectAllState}
              disabled={isToolbarDisabled || screenState !== "ready"}
              aria-label={t("importer.redesign.toolbar.selectAll")}
              onClick={toggleSelectAll}
            />
            <button
              type={"button"}
              className={
                "text-[13px] font-medium text-chalk disabled:cursor-not-allowed disabled:opacity-50"
              }
              disabled={isToolbarDisabled || screenState !== "ready"}
              onClick={toggleSelectAll}
            >
              {t("importer.redesign.toolbar.selectAll")}
            </button>
            <span className={"text-[13px] text-dimmed-1"}>
              {t("importer.redesign.toolbar.selectedOfTotal", {
                selected: selectedCount,
                total: summary.availableCount,
              })}
            </span>
          </div>

          <div className={"flex-1"} />

          <TextInput
            w={260}
            size={"sm"}
            leftSection={<IconSearch size={14} />}
            placeholder={t("importer.redesign.toolbar.searchWebPlaceholder", {
              source: sourceName,
            })}
            aria-label={t("importer.redesign.toolbar.searchWebPlaceholder", {
              source: sourceName,
            })}
            value={searchInput}
            onChange={(event) => setSearchInput(event.currentTarget.value)}
          />

          {sortOptions.length > 1 && (
            <Select
              w={160}
              size={"sm"}
              data={sortOptions}
              value={activeOrderBy}
              allowDeselect={false}
              rightSection={
                <IconChevronDown size={14} className={"text-subtle"} />
              }
              aria-label={t("importer.redesign.toolbar.sortLabel")}
              onChange={(value) => {
                if (value != null) {
                  setOrderBy(value as ImporterOrderBy);
                }
              }}
            />
          )}
        </div>
      )}

      {screenState === "error" && (
        <ImporterWebErrorState
          sourceName={sourceName}
          errorKind={queueErrorKind}
          isRetrying={isRetryingQueue}
          onRetry={() => {
            void retryQueue();
          }}
          onReconnect={() => setConnectionModalOpened(true)}
        />
      )}

      {connectionModalOpened && (
        <PreferencesConnectionModal
          type={
            connection?.type ??
            (normalizedSource as unknown as UserConnectionDto.type)
          }
          opened={connectionModalOpened}
          onClose={() => setConnectionModalOpened(false)}
        />
      )}

      {screenState === "invalid" && (
        <CenteredErrorMessage
          className={"py-8"}
          message={t("importer.emptyStates.error")}
        />
      )}

      {screenState === "ready" && (
        <>
          {entriesQuery.isError && (
            <ImporterWebInlineError
              sourceName={sourceName}
              errorKind={queueErrorKind}
              isRetrying={isRetryingQueue}
              onRetry={() => {
                void retryQueue();
              }}
              onReconnect={() => setConnectionModalOpened(true)}
            />
          )}

          <div className={"flex flex-col gap-1"}>
            <div
              className={
                "flex h-[28px] items-center gap-3 px-3 text-[11px] font-medium text-dimmed-1"
              }
            >
              <span className={"w-4 shrink-0"} />
              <span className={"w-[36px] shrink-0"} />
              <span className={"flex-1"}>
                {t("importer.redesign.columns.game")}
              </span>
              {summary.hasPlaytime && (
                <span className={"w-[120px] shrink-0"}>
                  {t("importer.redesign.columns.playtime")}
                </span>
              )}
              <span className={"w-[148px] shrink-0"}>
                {t("importer.redesign.columns.status")}
              </span>
            </div>

            <div className={"flex flex-col gap-[2px]"}>
              {items.map((item) => {
                const status: ImporterWebRowStatus = getRowStatus(
                  item.gameId,
                  item.isInLibrary,
                );

                return (
                  <ImporterWebGameRow
                    key={item.gameId}
                    item={item}
                    status={status}
                    selected={isSelected(item.gameId)}
                    showPlaytimeColumn={summary.hasPlaytime}
                    onToggle={toggleGame}
                  />
                );
              })}
            </div>

            {items.length === 0 && debouncedSearch != null && (
              <p className={"m-0 py-8 text-center text-[13px] text-subtle"}>
                {t("importer.emptyStates.searchEmpty")}
              </p>
            )}

            <div ref={sentinelRef} className={"h-px w-full"} aria-hidden />

            {entriesQuery.isFetchingNextPage && (
              <div
                className={"flex items-center justify-center py-2"}
                aria-hidden
              >
                <IconLoader2
                  size={16}
                  className={cn("animate-spin text-dimmed-1")}
                />
              </div>
            )}
          </div>

          <ImporterWebFooter
            phase={phase}
            selectedCount={selectedCount}
            availableCount={summary.availableCount}
            isIgnoring={isIgnoring}
            progress={progress}
            initialStatus={initialStatus}
            onInitialStatusChange={setInitialStatus}
            selectedCollectionIds={selectedCollectionIds}
            onSelectedCollectionIdsChange={setSelectedCollectionIds}
            userId={userId}
            onImportAll={() => {
              void startImport({ mode: "all" });
            }}
            onImportSelected={() => {
              void startImport({ mode: "selected" });
            }}
            onIgnore={() => {
              void ignoreSelected();
            }}
            onStop={requestStopImport}
            onContinue={continueImporting}
            onRetryFailed={() => {
              void startImport({ mode: "retryFailed" });
            }}
            statusLabel={statusLabel}
          />
        </>
      )}
    </div>
  );
};

export { ImporterWebView };
