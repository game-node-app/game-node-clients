import { Box, Group, Image, Text } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { useEffect } from "react";
import { useTranslation } from "@repo/locales";
import {
  FindAvailableConnectionsResponseDto,
  UserConnectionDto,
} from "@repo/wrapper/server";
import { IconChevronRight, IconSparkles } from "@tabler/icons-react";
import { useAvailableConnections } from "#@/components/connections/hooks/useAvailableConnections";
import { useRetryConnectionSync } from "#@/components/connections/hooks/useRetryConnectionSync";
import { getConnectionName } from "#@/components/connections/util/getConnectionName";
import { getConnectionSyncFailureMessageKey } from "#@/components/connections/util/connectionSyncState";
import { CenteredLoading } from "#@/components/general/CenteredLoading";
import { usePreferencesConnectionStatus } from "#@/components/preferences/handlers/connections/PreferencesConnectionItem";
import { PreferencesConnectionModal } from "#@/components/preferences/handlers/connections/PreferencesConnectionModal";
import { SettingsButton } from "#@/components/settings/common/SettingsButton";
import { SettingsCard } from "#@/components/settings/common/SettingsCard";
import { SettingsPill } from "#@/components/settings/common/SettingsPill";
import { SettingsRow } from "#@/components/settings/common/SettingsRow";
import { SettingsSection } from "#@/components/settings/common/SettingsSection";
import { useSettingsModalState } from "#@/components/settings/hooks/useSettingsModalState";
import { getServerStoredIcon, Link } from "#@/util";

type AvailableConnection = FindAvailableConnectionsResponseDto;

const CONNECTION_ROW_CLASS_NAME = "gap-2 py-2.5 sm:gap-4 sm:py-4";

/**
 * Settings-styled version of `PreferencesConnectionItem`: same status logic
 * (`usePreferencesConnectionStatus`) and setup modal, drawn as a `SettingsRow`.
 */
function SettingsConnectionRow({
  connection,
}: {
  connection: AvailableConnection;
}) {
  const { t } = useTranslation();
  const type = connection.type;
  const [modalOpened, modalUtils] = useDisclosure();
  const {
    userConnection,
    isLookupError,
    requiresReauth,
    isSyncFailed,
    isConnected,
    isEligible,
  } = usePreferencesConnectionStatus(type);
  const retrySync = useRetryConnectionSync();

  // The raw error is only logged; the user sees a plain message and a retry action.
  useEffect(() => {
    if (isLookupError) console.error(userConnection.error);
  }, [isLookupError, userConnection.error]);

  const description = isLookupError ? (
    <Text
      component={"span"}
      fz={13}
      c={"inherit"}
      className={"text-status-danger-text"}
    >
      {t("mobile.preferences.connectionLoadFailed")}
    </Text>
  ) : requiresReauth ? (
    t("preferences.messages.reauthRequired")
  ) : isSyncFailed ? (
    <Text
      component={"span"}
      fz={13}
      c={"inherit"}
      className={"text-status-warning-text"}
    >
      {t(
        getConnectionSyncFailureMessageKey(
          type,
          userConnection.data?.lastSyncOutcome,
        ),
      )}
    </Text>
  ) : isConnected ? (
    t("importer.connection.connectedAs", {
      username: userConnection.data!.sourceUsername,
    })
  ) : (
    t("preferences.statuses.notConnected")
  );

  return (
    <>
      <PreferencesConnectionModal
        type={type}
        opened={modalOpened}
        onClose={modalUtils.close}
      />
      <SettingsRow
        className={CONNECTION_ROW_CLASS_NAME}
        stackRightSection
        leftSection={
          <Box
            className={
              "flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-nav-raised"
            }
          >
            <Image
              alt={t("preferences.labels.connectionIcon")}
              src={getServerStoredIcon(type.valueOf())}
              w={20}
              h={20}
              fit={"contain"}
            />
          </Box>
        }
        title={
          // The server can list types newer than this client's wrapper (getConnectionName would throw).
          Object.values<string>(UserConnectionDto.type).includes(type)
            ? getConnectionName(type as unknown as UserConnectionDto.type)
            : connection.name
        }
        titleBadges={
          requiresReauth ? (
            <SettingsPill tone={"danger"} withDot>
              {t("preferences.statuses.reauthRequired")}
            </SettingsPill>
          ) : isSyncFailed ? (
            <SettingsPill tone={"danger"} withDot>
              {t("onboarding.stores.importFailed")}
            </SettingsPill>
          ) : isConnected ? (
            <SettingsPill tone={"success"} withDot>
              {t("preferences.statuses.connected")}
            </SettingsPill>
          ) : undefined
        }
        description={description}
        rightSection={
          <Group gap={6} justify={"flex-end"}>
            {isConnected && !requiresReauth && !isSyncFailed && isEligible && (
              <SettingsButton
                component={Link}
                href={`/importer/${type.valueOf()}`}
                variant={"ghost"}
              >
                {t("importer.connection.importGames")}
              </SettingsButton>
            )}
            {isConnected && isSyncFailed && (
              <SettingsButton
                variant={"primary"}
                loading={retrySync.isPending}
                onClick={() => {
                  retrySync.mutate(type);
                }}
              >
                {t("actions.retry")}
              </SettingsButton>
            )}
            {requiresReauth ? (
              <SettingsButton variant={"primary"} onClick={modalUtils.open}>
                {t("importer.connection.reconnect")}
              </SettingsButton>
            ) : isConnected ? (
              <SettingsButton variant={"secondary"} onClick={modalUtils.open}>
                {t("importer.connection.configure")}
              </SettingsButton>
            ) : !isLookupError ? (
              <SettingsButton variant={"primary"} onClick={modalUtils.open}>
                {t("importer.connection.connect")}
              </SettingsButton>
            ) : (
              <SettingsButton
                variant={"secondary"}
                loading={userConnection.isFetching}
                onClick={() => {
                  userConnection.refetch().catch(console.error);
                }}
              >
                {t("actions.retry")}
              </SettingsButton>
            )}
          </Group>
        }
      />
    </>
  );
}

export function SettingsConnectionsTab() {
  const { t } = useTranslation();
  const { select } = useSettingsModalState();
  const { data, isLoading, isError } = useAvailableConnections();

  return (
    <>
      <SettingsSection
        sectionId="platforms"
        title={t("settings.connections.platforms.title")}
        description={t("settings.connections.platforms.description")}
      >
        <SettingsCard>
          {isLoading && <CenteredLoading className={"py-8"} />}
          {isError && (
            <Text
              fz={13}
              className={"px-5 py-6 text-center text-status-danger-text"}
            >
              {t("preferences.messages.availableConnectionsError")}
            </Text>
          )}
          {data?.length === 0 && (
            <Text fz={13} className={"px-5 py-6 text-center text-dimmed-2"}>
              {t("settings.connections.platforms.empty")}
            </Text>
          )}
          {data?.map((connection) => (
            <SettingsConnectionRow
              key={connection.type.valueOf()}
              connection={connection}
            />
          ))}
        </SettingsCard>
      </SettingsSection>
      <SettingsSection
        title={t("settings.connections.mcp.title")}
        description={t("settings.connections.mcp.description")}
      >
        <SettingsCard>
          <SettingsRow
            className={CONNECTION_ROW_CLASS_NAME}
            stackRightSection
            Icon={IconSparkles}
            title={t("mcp.title")}
            description={t("settings.connections.mcp.rowDescription")}
            rightSection={
              <SettingsButton
                variant={"secondary"}
                rightSection={<IconChevronRight size={14} />}
                classNames={{ section: "ms-1.5" }}
                onClick={() => select("mcp")}
              >
                {t("settings.connections.mcp.action")}
              </SettingsButton>
            }
          />
        </SettingsCard>
      </SettingsSection>
    </>
  );
}
