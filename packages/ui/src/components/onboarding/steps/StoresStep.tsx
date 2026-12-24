import { useState } from "react";
import { Button, Skeleton, Text, Title } from "@mantine/core";
import {
  IconArrowRight,
  IconDeviceGamepad2,
  IconEyeOff,
} from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import { UserConnectionDto } from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { useProfileMetricsOverview } from "#@/components/profile/hooks/useProfileMetricsOverview";
import { PreferencesConnectionModal } from "#@/components/preferences/handlers/connections/PreferencesConnectionModal";
import { useOpenExternalUrl } from "#@/context";
import { cn } from "#@/util";
import { getServerStoredIcon } from "#@/util/getServerStoredImages";
import { useOnboarding } from "../context/OnboardingProvider";
import { StoreConnectRow } from "../primitives/StoreConnectRow";
import { StickyActionBar } from "../primitives/StickyActionBar";
import {
  getStorePrivacyUrl,
  requiresReauth,
  useOnboardingStores,
  type StoreConnectionRow,
} from "../stores/useOnboardingStores";
import { useStoreRowLabels } from "../stores/useStoreRowLabels";
import stepClasses from "./steps.module.css";
import classes from "../stores/StoresStep.module.css";

function StoreIcon({ type }: { type: UserConnectionDto.type }) {
  return (
    <img
      src={getServerStoredIcon(type.valueOf())}
      alt=""
      width={20}
      height={20}
      loading="lazy"
      decoding="async"
    />
  );
}

/**
 * Store connections of the flow. Connecting reuses the preferences connection
 * modal (and its OAuth round trip, which returns to this step); the action that
 * leaves the step starts the import in the background and never waits for it.
 */
export function StoresStep() {
  const { t } = useTranslation();
  const userId = useUserId();
  const { isCompact, next, back, goTo, startedImports, markImportsStarted } =
    useOnboarding();
  const stores = useOnboardingStores();
  const openExternalUrl = useOpenExternalUrl();
  const { describe, title, actionLabel } = useStoreRowLabels();
  const metricsQuery = useProfileMetricsOverview(userId ?? "");
  const [modalType, setModalType] = useState<UserConnectionDto.type | null>(
    null,
  );
  const [othersOpen, setOthersOpen] = useState(false);

  const shelfCount = metricsQuery.data?.totalGames;
  const primaryLabel =
    shelfCount == null
      ? t("onboarding.common.continue")
      : shelfCount > 0
        ? t("onboarding.stores.continueWithGames", { count: shelfCount })
        : stores.hasImportSource
          ? t("onboarding.stores.continueImporting")
          : t("onboarding.stores.connectLater");

  const openConnect = (type: UserConnectionDto.type) => setModalType(type);

  // A failed sync retries on the server; a row that needs a new login reopens
  // the connection modal instead.
  const retryRow = (row: StoreConnectionRow) => {
    if (row.state === "error" && !requiresReauth(row.connection)) {
      void stores.retrySync(row.type);

      return;
    }

    openConnect(row.type);
  };

  const renderRow = (row: StoreConnectionRow) => {
    const privacyUrl = getStorePrivacyUrl(row);

    return (
      <StoreConnectRow
        key={row.type}
        icon={<StoreIcon type={row.type} />}
        name={title(row)}
        description={describe(row)}
        state={row.state}
        actionLabel={actionLabel(row.state)}
        disabled={row.state === "syncing"}
        onAction={row.state === "syncing" ? undefined : () => retryRow(row)}
        secondaryAction={
          privacyUrl
            ? {
                label: t("importer.redesign.privateLibrary.openPrivacy", {
                  source: row.name,
                }),
                onClick: () => void openExternalUrl(privacyUrl),
              }
            : undefined
        }
      />
    );
  };

  const handlePrimary = () => {
    const pendingTypes = stores.importableTypes.filter(
      (type) => !startedImports.includes(type),
    );

    if (pendingTypes.length > 0) {
      // Marked before the request so a refresh or a second click never imports
      // the same store twice. The import never blocks the navigation.
      markImportsStarted(pendingTypes);
      void stores.startImports(pendingTypes);
    }

    next();
  };

  const primary = (
    <Button
      color="brand"
      radius="md"
      size="md"
      rightSection={<IconArrowRight size={16} />}
      onClick={handlePrimary}
    >
      {primaryLabel}
    </Button>
  );
  const secondary = (
    <Button
      variant="default"
      radius="md"
      size="md"
      onClick={() => goTo("games")}
    >
      {t("onboarding.stores.addManually")}
    </Button>
  );

  return (
    <div
      className={cn(
        stepClasses.step,
        isCompact && stepClasses.compact,
        classes.step,
      )}
    >
      <header className={stepClasses.header}>
        <Title order={1} className={stepClasses.title}>
          {t(
            isCompact
              ? "onboarding.stores.titleCompact"
              : "onboarding.stores.title",
          )}
        </Title>
        <Text component="p" className={stepClasses.description}>
          {t(
            isCompact
              ? "onboarding.stores.descriptionCompact"
              : "onboarding.stores.description",
          )}
        </Text>
      </header>

      <div className={classes.body}>
        {stores.availableError || stores.connectionsError ? (
          <div className={classes.errorBanner} role="alert">
            <span>{t("onboarding.stores.connectionsError")}</span>
            <Button
              variant="subtle"
              color="gray"
              size="compact-sm"
              onClick={stores.refetch}
            >
              {t("onboarding.common.retry")}
            </Button>
          </div>
        ) : null}

        <div className={classes.storeList}>
          {stores.isLoading
            ? Array.from({ length: 3 }, (_, index) => (
                <Skeleton
                  key={`store-skeleton-${index}`}
                  height={isCompact ? 68 : 74}
                  radius={isCompact ? 16 : 12}
                />
              ))
            : stores.primaryStores.map(renderRow)}
        </div>

        {stores.otherStores.length > 0 && !isCompact ? (
          <div className={classes.otherStores}>
            <span className={classes.otherLabel}>
              {t("onboarding.stores.otherStores")}
            </span>
            <div className={classes.otherChips}>
              {stores.otherStores.map((row) => (
                <button
                  key={row.type}
                  type="button"
                  className={cn(
                    classes.otherChip,
                    row.state === "connected" && classes.otherChipConnected,
                  )}
                  onClick={() => openConnect(row.type)}
                >
                  {row.state === "connected" ? row.name : `+ ${row.name}`}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {stores.otherStores.length > 0 && isCompact ? (
          <div className={classes.otherGrouped}>
            <button
              type="button"
              className={classes.otherGroupedButton}
              aria-expanded={othersOpen}
              onClick={() => setOthersOpen((open) => !open)}
            >
              <span className={classes.iconTile} aria-hidden="true">
                <IconDeviceGamepad2 size={18} stroke={1.8} />
              </span>
              <span className={classes.otherGroupedText}>
                <span className={classes.otherGroupedName}>
                  {stores.otherStores.map((row) => row.name).join(" · ")}
                </span>
                <span className={classes.otherGroupedHint}>
                  {t("onboarding.stores.descriptions.other")}
                </span>
              </span>
              <span className={classes.otherGroupedAction}>
                {othersOpen
                  ? t("onboarding.common.close")
                  : t("onboarding.common.seeMore")}
              </span>
            </button>

            {othersOpen ? (
              <div className={classes.storeList}>
                {stores.otherStores.map(renderRow)}
              </div>
            ) : null}
          </div>
        ) : null}

        <p className={classes.readOnly}>
          <IconEyeOff size={14} stroke={1.8} aria-hidden="true" />
          <span>{t("onboarding.stores.readOnly")}</span>
        </p>

        {stores.isPollingSuspended ? (
          <p className={classes.backgroundNote} aria-live="polite">
            {t("onboarding.stores.backgroundImport")}
          </p>
        ) : null}
      </div>

      {isCompact ? (
        <StickyActionBar className={stepClasses.ctaBar}>
          {primary}
          {secondary}
        </StickyActionBar>
      ) : (
        <div className={stepClasses.ctaRow}>
          {primary}
          {secondary}
          <Button
            variant="subtle"
            color="gray"
            radius="md"
            size="md"
            onClick={back}
          >
            {t("onboarding.common.back")}
          </Button>
        </div>
      )}

      {modalType ? (
        <PreferencesConnectionModal
          type={modalType}
          opened
          onClose={() => setModalType(null)}
        />
      ) : null}
    </div>
  );
}
