import { Link } from "#@/util";
import { useOpenExternalUrl } from "#@/context";
import {
  getImporterQueueErrorCopyKey,
  type ImporterQueueErrorKind,
} from "#@/components/importer/util/importerFormat";
import { Button, Skeleton } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import {
  IconAlertTriangle,
  IconCircleCheck,
  IconLock,
} from "@tabler/icons-react";

const SKELETON_ROW_COUNT = 8;

/**
 * Loading placeholder for the queue. Mirrors the row metrics so the layout
 * doesn't jump once the entries arrive.
 */
const ImporterWebLoadingSkeleton = () => {
  return (
    <div
      className={"flex w-full flex-col gap-[2px]"}
      data-testid="importer-loading-skeleton"
      aria-hidden
    >
      {Array.from({ length: SKELETON_ROW_COUNT }).map((_, index) => (
        <div
          key={index}
          className={"flex h-[52px] w-full items-center gap-3 px-3"}
        >
          <Skeleton height={16} width={16} radius={4} className={"shrink-0"} />
          <Skeleton height={48} width={36} radius={3} className={"shrink-0"} />
          <div className={"flex min-w-0 flex-1 flex-col gap-[6px]"}>
            <Skeleton height={12} width={"45%"} radius={2} />
            <Skeleton height={10} width={"30%"} radius={2} />
          </div>
          <Skeleton height={12} width={48} radius={2} className={"shrink-0"} />
        </div>
      ))}
    </div>
  );
};

export interface ImporterWebAllImportedProps {
  userId: string | undefined;
  sourceName: string;
  username?: string | null;
}

/** W3 · source fully imported. */
const ImporterWebAllImported = ({
  userId,
  sourceName,
  username,
}: ImporterWebAllImportedProps) => {
  const { t } = useTranslation();

  return (
    <div
      className={"flex flex-col items-center gap-4 py-12 text-center"}
      data-slot="importer-web-all-imported"
    >
      <div
        className={"flex size-14 items-center justify-center rounded-full"}
        style={{
          backgroundColor:
            "color-mix(in srgb, var(--gn-status-success-text) 12%, transparent)",
        }}
      >
        <IconCircleCheck size={28} className={"text-status-success-text"} />
      </div>

      <h2 className={"m-0 text-[20px] font-semibold text-foreground"}>
        {t("importer.redesign.allImported.webTitle")}
      </h2>

      <p className={"m-0 max-w-[420px] text-[14px] text-subtle"}>
        {username
          ? t("importer.redesign.allImported.webBody", {
              source: sourceName,
              username,
            })
          : t("importer.redesign.allImported.webBodyNoUser", {
              source: sourceName,
            })}
      </p>

      <Link href={`/library/${userId}`}>
        <Button size={"sm"} radius={"xs"}>
          {t("importer.redesign.result.viewLibrary")}
        </Button>
      </Link>

      <p className={"m-0 max-w-[420px] text-[12px] text-dimmed-1"}>
        {t("importer.redesign.allImported.webTip", { source: sourceName })}
      </p>
    </div>
  );
};

export interface ImporterWebErrorStateProps {
  sourceName: string;
  errorKind: ImporterQueueErrorKind;
  isRetrying: boolean;
  onRetry: () => void;
  onReconnect: () => void;
}

/** W-error · the provider sync failed or the queue could not be read. */
const ImporterWebErrorState = ({
  sourceName,
  errorKind,
  isRetrying,
  onRetry,
  onReconnect,
}: ImporterWebErrorStateProps) => {
  const { t } = useTranslation();
  const requiresReauth = errorKind === "reauth_required";

  return (
    <div
      className={"flex flex-col items-center gap-4 py-8 text-center"}
      data-slot="importer-web-error"
      data-error-kind={errorKind}
    >
      <div
        className={"flex size-14 items-center justify-center rounded-full"}
        style={{
          backgroundColor:
            "color-mix(in srgb, var(--gn-status-danger-text) 12%, transparent)",
        }}
      >
        <IconAlertTriangle size={26} className={"text-status-danger-text"} />
      </div>

      <h2 className={"m-0 text-[20px] font-semibold text-foreground"}>
        {t("importer.emptyStates.error")}
      </h2>

      <p className={"m-0 max-w-[460px] text-[14px] text-subtle"}>
        {t(getImporterQueueErrorCopyKey(errorKind), { source: sourceName })}
      </p>

      <div className={"flex flex-wrap items-center justify-center gap-3"}>
        {requiresReauth && (
          <Button
            size={"sm"}
            radius={"xs"}
            disabled={isRetrying}
            onClick={onReconnect}
          >
            {t("importer.connection.reconnect")}
          </Button>
        )}
        <Button
          size={"sm"}
          radius={"xs"}
          variant={requiresReauth ? "default" : undefined}
          loading={isRetrying}
          disabled={isRetrying}
          onClick={onRetry}
        >
          {t("importer.redesign.privateLibrary.tryAgain")}
        </Button>
      </div>
    </div>
  );
};

export interface ImporterWebPrivateLibraryProps {
  source: string;
  sourceName: string;
  username?: string | null;
  privacyUrl: string | null;
  isRetrying: boolean;
  onRetry: () => void;
}

/** Inline banner for a failed next page or a refetch while an active flow stays mounted. */
const ImporterWebInlineError = ({
  sourceName,
  errorKind,
  isRetrying,
  onRetry,
  onReconnect,
}: ImporterWebErrorStateProps) => {
  const { t } = useTranslation();
  const requiresReauth = errorKind === "reauth_required";

  return (
    <div
      role={"alert"}
      className={
        "flex w-full flex-wrap items-center gap-3 rounded-[8px] border border-solid bg-paper-7 px-4 py-3"
      }
      data-slot="importer-web-inline-error"
      data-error-kind={errorKind}
    >
      <IconAlertTriangle
        size={18}
        className={"shrink-0 text-status-danger-text"}
      />
      <p className={"m-0 min-w-[200px] flex-1 text-[13px] text-chalk"}>
        {t(getImporterQueueErrorCopyKey(errorKind), { source: sourceName })}
      </p>
      <div className={"flex flex-wrap items-center gap-2"}>
        {requiresReauth && (
          <Button
            size={"xs"}
            radius={"xs"}
            disabled={isRetrying}
            onClick={onReconnect}
          >
            {t("importer.connection.reconnect")}
          </Button>
        )}
        <Button
          size={"xs"}
          radius={"xs"}
          variant={requiresReauth ? "default" : undefined}
          loading={isRetrying}
          disabled={isRetrying}
          onClick={onRetry}
        >
          {t("importer.redesign.privateLibrary.tryAgain")}
        </Button>
      </div>
    </div>
  );
};

/** W4 · the source refused to expose the library. */
const ImporterWebPrivateLibrary = ({
  source,
  sourceName,
  username,
  privacyUrl,
  isRetrying,
  onRetry,
}: ImporterWebPrivateLibraryProps) => {
  const { t } = useTranslation();
  const openExternalUrl = useOpenExternalUrl();

  const isSteam = source === "steam";
  const steps = [
    isSteam
      ? t("importer.redesign.privateLibrary.step1SteamWeb")
      : t("importer.redesign.privateLibrary.step1Generic", {
          source: sourceName,
        }),
    isSteam
      ? t("importer.redesign.privateLibrary.step2SteamWeb")
      : t("importer.redesign.privateLibrary.step2Generic"),
    t("importer.redesign.privateLibrary.step3Web"),
  ];

  return (
    <div
      className={"flex flex-col items-center gap-4 py-8 text-center"}
      data-slot="importer-web-private-library"
    >
      <div
        className={"flex size-14 items-center justify-center rounded-full"}
        style={{
          backgroundColor:
            "color-mix(in srgb, var(--gn-status-warning-text) 14%, transparent)",
        }}
      >
        <IconLock size={26} className={"text-status-warning-text"} />
      </div>

      <h2 className={"m-0 text-[20px] font-semibold text-foreground"}>
        {t("importer.redesign.privateLibrary.webTitle")}
      </h2>

      <p className={"m-0 max-w-[460px] text-[14px] text-subtle"}>
        {username
          ? t("importer.redesign.privateLibrary.webBody", {
              source: sourceName,
              username,
            })
          : t("importer.redesign.privateLibrary.webBodyNoUser", {
              source: sourceName,
            })}
      </p>

      <div
        className={
          "flex w-full max-w-[520px] flex-col gap-[10px] rounded-[8px] border border-solid bg-paper-7 px-4 py-3 text-left"
        }
        style={{
          borderColor:
            "color-mix(in srgb, var(--gn-status-warning-text) 35%, transparent)",
        }}
      >
        {steps.map((step, index) => (
          <div key={step} className={"flex items-center gap-3"}>
            <span
              className={
                "flex size-6 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold text-status-warning-text"
              }
              style={{
                backgroundColor:
                  "color-mix(in srgb, var(--gn-status-warning-text) 16%, transparent)",
              }}
            >
              {index + 1}
            </span>
            <span className={"text-[14px] text-chalk"}>{step}</span>
          </div>
        ))}
      </div>

      <div className={"flex flex-wrap items-center justify-center gap-3"}>
        <Button
          size={"sm"}
          radius={"xs"}
          loading={isRetrying}
          disabled={isRetrying}
          onClick={onRetry}
        >
          {t("importer.redesign.privateLibrary.tryAgain")}
        </Button>
        {privacyUrl != null && (
          <Button
            size={"sm"}
            radius={"xs"}
            variant={"default"}
            onClick={() => {
              void openExternalUrl(privacyUrl);
            }}
          >
            {t("importer.redesign.privateLibrary.openPrivacy", {
              source: sourceName,
            })}
          </Button>
        )}
      </div>
    </div>
  );
};

export {
  ImporterWebAllImported,
  ImporterWebErrorState,
  ImporterWebInlineError,
  ImporterWebLoadingSkeleton,
  ImporterWebPrivateLibrary,
};
