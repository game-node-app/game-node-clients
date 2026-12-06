import { Button, Image } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { useTranslation } from "@repo/locales";
import {
  ApiError,
  OwnUserConnectionDto,
  UserConnectionDto,
} from "@repo/wrapper/server";
import { useEffect } from "react";
import { useOwnUserConnectionByType } from "#@/components/connections/hooks/useOwnUserConnectionByType";
import { getConnectionName } from "#@/components/connections/util/getConnectionName";
import { PreferencesConnectionModal } from "#@/components/preferences/handlers/connections/PreferencesConnectionModal";
import { Link } from "#@/util";
import { getServerStoredIcon } from "#@/util/getServerStoredImages";
import { CARD_BUTTON_PROPS } from "#@/components/preferences/list/cardButtonProps";
import { usePreferencesList } from "#@/components/preferences/list/CardRowContext";
import { CardRow } from "#@/components/preferences/list/CardRow";
import type = UserConnectionDto.type;

interface Props {
  type: type;
}

const PreferencesConnectionRow = ({ type }: Props) => {
  const { t } = useTranslation();
  const { openExternal, resolveHref } = usePreferencesList();
  const userConnection = useOwnUserConnectionByType(type);
  const refetchConnection = userConnection.refetch;
  const [modalOpened, modalUtils] = useDisclosure();

  const isLookupError =
    userConnection.error &&
    !(
      userConnection.error instanceof ApiError &&
      userConnection.error.status === 404
    );

  const requiresReauth =
    userConnection.data?.authStatus ===
    OwnUserConnectionDto.authStatus.REAUTH_REQUIRED;

  const isConnected = userConnection.data != null;
  const isEligible = Boolean(userConnection.data?.isImporterViable);
  const canImport = isConnected && !requiresReauth && isEligible;

  // The raw error is only logged; the user sees a plain message and a retry action.
  useEffect(() => {
    if (isLookupError) console.error(userConnection.error);
  }, [isLookupError, userConnection.error]);

  const description = isConnected ? (
    <>
      <span className="text-dimmed-2">
        {userConnection.data!.sourceUsername}
      </span>
      {" · "}
      <span
        className={
          requiresReauth
            ? "text-status-warning-text"
            : "text-status-success-text"
        }
      >
        {requiresReauth
          ? t("preferences.statuses.reauthRequired")
          : t("preferences.statuses.connected")}
      </span>
    </>
  ) : isLookupError ? (
    <span className="text-status-danger-text">
      {t("mobile.preferences.connectionLoadFailed")}
    </span>
  ) : (
    t("preferences.statuses.notConnected")
  );

  // Primary action sits on the row; secondary ones (reconnect/import) go under the text so a
  // long username never has to compete with two buttons for the same line.
  const trailing = isConnected ? (
    <Button
      {...CARD_BUTTON_PROPS}
      variant="default"
      onClick={modalUtils.open}
      aria-label={t("importer.connection.configure")}
    >
      {t("importer.connection.configure")}
    </Button>
  ) : !isLookupError ? (
    <Button
      {...CARD_BUTTON_PROPS}
      variant="light"
      onClick={modalUtils.open}
      aria-label={t("importer.connection.connect")}
    >
      {t("importer.connection.connect")}
    </Button>
  ) : (
    <Button
      {...CARD_BUTTON_PROPS}
      variant="default"
      loading={userConnection.isFetching}
      onClick={() => {
        refetchConnection().catch(console.error);
      }}
      aria-label={t("actions.retry")}
    >
      {t("actions.retry")}
    </Button>
  );

  const importHref = `/importer/${type.valueOf()}`;

  const footer =
    requiresReauth || canImport ? (
      <div className="mt-2 flex flex-wrap gap-3">
        {requiresReauth && (
          <Button
            {...CARD_BUTTON_PROPS}
            color="yellow"
            variant="light"
            onClick={modalUtils.open}
            aria-label={t("importer.connection.reconnect")}
          >
            {t("importer.connection.reconnect")}
          </Button>
        )}
        {canImport && (
          <Button
            component={Link}
            href={resolveHref?.(importHref) ?? importHref}
            {...CARD_BUTTON_PROPS}
            variant="light"
          >
            {t("importer.connection.importGames")}
          </Button>
        )}
      </div>
    ) : undefined;

  return (
    <CardRow
      icon={
        <Image
          alt={t("preferences.labels.connectionIcon")}
          src={getServerStoredIcon(type.valueOf())}
          className="shrink-0 object-contain"
          w={24}
          h={24}
        />
      }
      title={getConnectionName(type)}
      description={description}
      trailing={trailing}
      footer={footer}
    >
      <PreferencesConnectionModal
        type={type}
        opened={modalOpened}
        onClose={modalUtils.close}
        onRedirect={openExternal}
      />
    </CardRow>
  );
};

export { PreferencesConnectionRow };
