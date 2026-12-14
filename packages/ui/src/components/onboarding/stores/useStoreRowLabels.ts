import { useTranslation } from "@repo/locales";
import { UserConnectionDto } from "@repo/wrapper/server";
import { getConnectionSyncFailureMessageKey } from "#@/components/connections/util/connectionSyncState";
import type { OnboardingStoreState } from "../types";
import { requiresReauth, type StoreConnectionRow } from "./useOnboardingStores";

/** Copy of the available row of each known store. */
function getDescriptionKey(row: StoreConnectionRow) {
  if (row.type === UserConnectionDto.type.STEAM) {
    return "onboarding.stores.descriptions.steam" as const;
  }
  if (row.type === UserConnectionDto.type.PSN) {
    return "onboarding.stores.descriptions.playstation" as const;
  }
  if (row.type === UserConnectionDto.type.XBOX) {
    return "onboarding.stores.descriptions.xbox" as const;
  }
  if (row.type === UserConnectionDto.type.AMAZONGAMES) {
    return "onboarding.stores.descriptions.amazonGames" as const;
  }
  if (row.type === UserConnectionDto.type.RETROACHIEVEMENTS) {
    return "onboarding.stores.descriptions.retroAchievements" as const;
  }

  return "onboarding.stores.descriptions.other" as const;
}

/**
 * Copy of a store row, chosen from the real connection state: a connected
 * store says how many games are still waiting (when the server counted them),
 * an error row offers a retry, and an available one describes what it brings.
 */
export function useStoreRowLabels() {
  const { t } = useTranslation();

  const describe = (row: StoreConnectionRow) => {
    const connection = row.connection;

    if (row.state === "connected") {
      // Polling stopped before the server answered: the import keeps running
      // in the background, so the row reads as connected but never as synced.
      if (
        connection &&
        !connection.lastSyncedAt &&
        connection.isImporterViable
      ) {
        return t("onboarding.stores.syncingInBackground");
      }

      const pending = connection?.unprocessedCount ?? 0;

      return pending > 0
        ? t("onboarding.stores.pendingGames", { count: pending })
        : t("onboarding.stores.syncedLibrary");
    }

    if (row.state === "syncing") return t("onboarding.stores.importingGames");

    if (row.state === "error") {
      if (requiresReauth(connection)) {
        return t("preferences.statuses.reauthRequired");
      }

      return t(
        getConnectionSyncFailureMessageKey(
          row.type,
          connection?.lastSyncOutcome,
        ),
      );
    }

    return t(getDescriptionKey(row));
  };

  const title = (row: StoreConnectionRow) =>
    row.connection?.sourceUsername
      ? t("onboarding.stores.connectedAs", {
          store: row.name,
          account: row.connection.sourceUsername,
        })
      : row.name;

  const actionLabel = (state: OnboardingStoreState) => {
    if (state === "connected") return t("onboarding.common.connected");
    if (state === "syncing") return t("onboarding.stores.status.syncing");
    if (state === "error") return t("onboarding.stores.status.error");

    return t("onboarding.stores.status.available");
  };

  return { describe, title, actionLabel };
}
