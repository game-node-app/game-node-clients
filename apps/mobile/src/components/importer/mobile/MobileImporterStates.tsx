import { Button } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import {
  getImporterQueueErrorCopyKey,
  useOpenExternalUrl,
  type ImporterQueueErrorKind,
} from "@repo/ui";
import {
  IconAlertTriangle,
  IconCircleCheck,
  IconExternalLink,
  IconLock,
  IconRefresh,
} from "@tabler/icons-react";

const SKELETON_ROWS = [
  { title: "180px", meta: "120px" },
  { title: "140px", meta: "100px" },
  { title: "200px", meta: "130px" },
  { title: "160px", meta: "90px" },
  { title: "190px", meta: "120px" },
  { title: "150px", meta: "110px" },
  { title: "170px", meta: "100px" },
  { title: "130px", meta: "90px" },
];

/** M0: eight placeholder rows with the cover/checkbox geometry of a real row. */
export function MobileImporterSkeletonList() {
  const { t } = useTranslation();

  return (
    <div
      className="flex flex-col gap-[2px] p-2"
      role="status"
      aria-label={t("common.loading")}
      data-testid="mobile-importer-skeleton"
    >
      {SKELETON_ROWS.map((row, index) => (
        <div
          key={index}
          className="flex h-[70px] items-center gap-3 p-[6px]"
          data-testid="mobile-importer-skeleton-row"
        >
          <span className="size-4 shrink-0 animate-pulse rounded-[4px] bg-panel-raised" />
          <span className="h-[58px] w-[44px] shrink-0 animate-pulse rounded-[6px] bg-panel-raised" />
          <span className="flex min-w-0 flex-1 flex-col gap-2">
            <span
              className="h-[12px] animate-pulse rounded-[4px] bg-panel-raised"
              style={{ width: row.title }}
            />
            <span
              className="h-[10px] animate-pulse rounded-[4px] bg-panel-raised"
              style={{ width: row.meta }}
            />
          </span>
        </div>
      ))}
    </div>
  );
}

interface AllImportedProps {
  totalFound: number;
  username?: string | null;
  sourceName: string;
  onViewLibrary: () => void;
}

/** M6: every discovered game is already in the user's library. */
export function MobileImporterAllImported({
  totalFound,
  username,
  sourceName,
  onViewLibrary,
}: AllImportedProps) {
  const { t } = useTranslation();

  const body =
    totalFound > 0 && username
      ? t("importer.redesign.allImported.mobileBody", {
          count: totalFound,
          username,
          source: sourceName,
        })
      : totalFound > 0
        ? t("importer.redesign.allImported.mobileBodyNoUser", {
            count: totalFound,
            source: sourceName,
          })
        : t("importer.redesign.allImported.mobileBodyZero", {
            source: sourceName,
          });

  return (
    <div className="flex flex-col items-center gap-4 pt-[56px] text-center">
      <span
        className="flex size-14 items-center justify-center rounded-full"
        style={{
          backgroundColor:
            "color-mix(in srgb, var(--gn-status-success-text) 12%, transparent)",
        }}
      >
        <IconCircleCheck size={28} className="text-status-success-text" />
      </span>
      <h2 className="text-[18px] font-semibold leading-[26px] text-chalk">
        {t("importer.redesign.allImported.mobileTitle")}
      </h2>
      <p className="max-w-[300px] text-[14px] leading-[20px] text-subtle">
        {body}
      </p>
      <div className="w-[240px]">
        <Button fullWidth h={44} radius="xs" onClick={onViewLibrary}>
          {t("importer.redesign.result.viewLibrary")}
        </Button>
      </div>
      <p className="max-w-[280px] text-[12px] leading-[17px] text-dimmed-1">
        {t("importer.redesign.allImported.mobileTip", { source: sourceName })}
      </p>
    </div>
  );
}

interface InlineErrorProps {
  sourceName: string;
  errorKind: ImporterQueueErrorKind;
  isRetrying: boolean;
  onRetry: () => void;
  onReconnect: () => void;
}

/** Inline banner for a failed next page or a refetch while an active flow stays mounted. */
export function MobileImporterInlineError({
  sourceName,
  errorKind,
  isRetrying,
  onRetry,
  onReconnect,
}: InlineErrorProps) {
  const { t } = useTranslation();
  const requiresReauth = errorKind === "reauth_required";

  return (
    <div
      role="alert"
      className="mx-2 mb-2 flex flex-col gap-2 rounded-[8px] border border-solid border-line bg-panel-raised px-3 py-3"
      data-slot="importer-mobile-inline-error"
      data-error-kind={errorKind}
    >
      <div className="flex items-start gap-2">
        <IconAlertTriangle
          size={18}
          className="mt-[1px] shrink-0 text-status-danger-text"
        />
        <p className="text-[13px] leading-[18px] text-chalk">
          {t(getImporterQueueErrorCopyKey(errorKind), { source: sourceName })}
        </p>
      </div>
      <div className="flex flex-col gap-2">
        {requiresReauth ? (
          <Button
            fullWidth
            h={36}
            radius="xs"
            disabled={isRetrying}
            onClick={onReconnect}
          >
            {t("importer.connection.reconnect")}
          </Button>
        ) : null}
        <Button
          fullWidth
          h={36}
          radius="xs"
          variant={requiresReauth ? "default" : undefined}
          leftSection={<IconRefresh size={14} />}
          loading={isRetrying}
          disabled={isRetrying}
          onClick={onRetry}
        >
          {t("importer.redesign.privateLibrary.tryAgain")}
        </Button>
      </div>
    </div>
  );
}

interface ErrorStateProps {
  sourceName: string;
  errorKind: ImporterQueueErrorKind;
  isRetrying: boolean;
  onRetry: () => void;
  onReconnect: () => void;
}

/** M-error: provider sync failed or the queue could not be read. */
export function MobileImporterErrorState({
  sourceName,
  errorKind,
  isRetrying,
  onRetry,
  onReconnect,
}: ErrorStateProps) {
  const { t } = useTranslation();
  const requiresReauth = errorKind === "reauth_required";

  return (
    <div
      className="flex flex-col items-center gap-4 px-4 pt-[32px] text-center"
      data-error-kind={errorKind}
    >
      <span
        className="flex size-14 items-center justify-center rounded-full"
        style={{
          backgroundColor:
            "color-mix(in srgb, var(--gn-status-danger-text) 12%, transparent)",
        }}
      >
        <IconAlertTriangle size={28} className="text-status-danger-text" />
      </span>
      <h2 className="text-[18px] font-semibold leading-[26px] text-chalk">
        {t("importer.emptyStates.error")}
      </h2>
      <p className="max-w-[310px] text-[14px] leading-[20px] text-subtle">
        {t(getImporterQueueErrorCopyKey(errorKind), { source: sourceName })}
      </p>
      <div className="flex w-full flex-col gap-2">
        {requiresReauth ? (
          <Button
            fullWidth
            h={44}
            radius="xs"
            disabled={isRetrying}
            onClick={onReconnect}
          >
            {t("importer.connection.reconnect")}
          </Button>
        ) : null}
        <Button
          fullWidth
          h={44}
          radius="xs"
          variant={requiresReauth ? "default" : undefined}
          leftSection={<IconRefresh size={16} />}
          loading={isRetrying}
          disabled={isRetrying}
          onClick={onRetry}
        >
          {t("importer.redesign.privateLibrary.tryAgain")}
        </Button>
      </div>
    </div>
  );
}

interface PrivateLibraryProps {
  source: string;
  sourceName: string;
  privacyUrl: string | null;
  isRetrying: boolean;
  onRetry: () => void;
}

/** M7: the source refuses to expose the library. Retrying only helps after
 * the user makes the profile/games public there. */
export function MobileImporterPrivateLibrary({
  source,
  sourceName,
  privacyUrl,
  isRetrying,
  onRetry,
}: PrivateLibraryProps) {
  const { t } = useTranslation();
  const openExternalUrl = useOpenExternalUrl();

  const isSteam = source === "steam";
  const steps = isSteam
    ? [
        t("importer.redesign.privateLibrary.step1SteamMobile"),
        t("importer.redesign.privateLibrary.step2SteamMobile"),
        t("importer.redesign.privateLibrary.step3Mobile"),
      ]
    : [
        t("importer.redesign.privateLibrary.step1Generic", {
          source: sourceName,
        }),
        t("importer.redesign.privateLibrary.step2Generic"),
        t("importer.redesign.privateLibrary.step3Mobile"),
      ];

  return (
    <div className="flex flex-col items-center gap-4 px-4 pt-[32px] text-center">
      <span
        className="flex size-14 items-center justify-center rounded-full"
        style={{
          backgroundColor:
            "color-mix(in srgb, var(--gn-status-warning-text) 12%, transparent)",
        }}
      >
        <IconLock size={28} className="text-status-warning-text" />
      </span>
      <h2 className="text-[18px] font-semibold leading-[26px] text-chalk">
        {t("importer.redesign.privateLibrary.mobileTitle")}
      </h2>
      <p className="max-w-[310px] text-[14px] leading-[20px] text-subtle">
        {t("importer.redesign.privateLibrary.mobileBody", {
          source: sourceName,
        })}
      </p>
      <ol className="flex w-full flex-col gap-[14px] rounded-[8px] border border-solid border-line p-4 text-left">
        {steps.map((step, index) => (
          <li key={index} className="flex items-start gap-3">
            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-panel-raised text-[12px] font-medium text-chalk">
              {index + 1}
            </span>
            <span className="text-[14px] leading-[20px] text-chalk">
              {step}
            </span>
          </li>
        ))}
      </ol>
      <div className="flex w-full flex-col gap-2">
        {privacyUrl ? (
          <Button
            fullWidth
            h={44}
            radius="xs"
            leftSection={<IconExternalLink size={16} />}
            onClick={() => openExternalUrl(privacyUrl)}
          >
            {t("importer.redesign.privateLibrary.openPrivacy", {
              source: sourceName,
            })}
          </Button>
        ) : null}
        <Button
          fullWidth
          h={44}
          radius="xs"
          variant="default"
          leftSection={<IconRefresh size={16} />}
          loading={isRetrying}
          disabled={isRetrying}
          onClick={onRetry}
        >
          {t("importer.redesign.privateLibrary.tryAgain")}
        </Button>
      </div>
    </div>
  );
}
