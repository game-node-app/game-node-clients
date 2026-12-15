import {
  IconAlertTriangle,
  IconCheck,
  IconDeviceGamepad2,
  IconPencil,
  IconPlug,
  IconRefresh,
} from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import type { UserConnectionDto } from "@repo/wrapper/server";
import { getConnectionSyncFailureMessageKey } from "#@/components/connections/util/connectionSyncState";
import { cn } from "#@/util";
import {
  formatHomeV5ShortDate,
  getHomeV5RelativeTime,
  getHomeV5StoreLabelKey,
} from "./heroFormat";
import {
  isHomeV5SyncCardState,
  isHomeV5SyncLineState,
  type HomeV5SyncState,
} from "./heroSync";
import classes from "./HomeV5Hero.module.css";

export interface HomeV5SyncStatusProps {
  state: HomeV5SyncState;
  /** Line states draw under the hours; card states between buttons and covers. */
  variant: "line" | "card";
  layout: "web" | "mobile";
  gameName?: string;
  onOpenConnections: () => void;
  onRetry: (store: UserConnectionDto.type) => void;
  onMoveToPlaying?: () => void;
  onDismissSuggestion?: () => void;
}

const primaryButtonClassName =
  "inline-flex h-11 shrink-0 items-center justify-center rounded-lg bg-foreground px-[18px] text-sm font-semibold text-body transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

const secondaryButtonClassName =
  "inline-flex h-11 shrink-0 items-center justify-center rounded-lg bg-[color-mix(in_srgb,var(--gn-text)_10%,transparent)] px-[18px] text-sm font-semibold text-foreground transition-colors hover:bg-[color-mix(in_srgb,var(--gn-text)_18%,transparent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

/**
 * "Home v4 / Sincronização" of the V5 hero: exactly one of the seven states,
 * drawn as a line (up to date, syncing, manual hours) or as a card (no store,
 * reconnect, failed, status suggestion). The state itself is resolved by
 * `resolveHomeV5SyncState`; this component only renders it and calls back.
 */
export function HomeV5SyncStatus({
  state,
  variant,
  layout,
  gameName,
  onOpenConnections,
  onRetry,
  onMoveToPlaying,
  onDismissSuggestion,
}: HomeV5SyncStatusProps) {
  const { t, i18n } = useTranslation();

  if (variant === "line" && !isHomeV5SyncLineState(state)) return null;
  if (variant === "card" && !isHomeV5SyncCardState(state)) return null;

  if (variant === "line") {
    let icon;
    let text: string | undefined;

    if (state.kind === "upToDate") {
      const relative = getHomeV5RelativeTime(state.lastSyncedAt);
      const store = t(getHomeV5StoreLabelKey(state.store));
      const time =
        relative?.kind === "now"
          ? t("home.v5.hero.sync.time.now")
          : relative?.kind === "minutes"
            ? t("home.v5.hero.sync.time.minutes", { count: relative.count })
            : relative?.kind === "hours"
              ? t("home.v5.hero.sync.time.hours", { count: relative.count })
              : relative?.kind === "days"
                ? t("home.v5.hero.sync.time.days", { count: relative.count })
                : undefined;

      icon = <IconCheck size={16} aria-hidden />;
      text =
        time == null
          ? t("home.v5.hero.sync.upToDateNoTime", { store })
          : t("home.v5.hero.sync.upToDate", { store, time });
    } else if (state.kind === "syncing") {
      icon = <IconRefresh size={16} aria-hidden />;
      text = t("home.v5.hero.sync.syncing", {
        store: t(getHomeV5StoreLabelKey(state.store)),
      });
    } else if (state.kind === "manual") {
      icon = <IconPencil size={16} aria-hidden />;
      text = t("home.v5.hero.sync.manual");
    }

    if (!text) return null;

    return (
      <div
        className={cn(
          "flex items-center gap-1.5 text-sm text-media",
          classes.syncLine,
        )}
        data-slot="home-v5-sync-line"
      >
        <span className="shrink-0 text-media">{icon}</span>
        <span>{text}</span>
      </div>
    );
  }

  let icon;
  let title: string | undefined;
  let body: string | undefined;
  let actions;

  if (state.kind === "noStore") {
    icon = <IconPlug size={20} aria-hidden />;
    title = t("home.v5.hero.sync.noStoreTitle");
    body = t("home.v5.hero.sync.noStoreBody");
    actions = (
      <button
        type="button"
        className={primaryButtonClassName}
        onClick={onOpenConnections}
      >
        {t("home.v5.hero.sync.connect")}
      </button>
    );
  } else if (state.kind === "reauth") {
    const store = t(getHomeV5StoreLabelKey(state.store));
    const date = formatHomeV5ShortDate(state.lastSyncedAt, i18n.language);
    icon = <IconAlertTriangle size={20} aria-hidden />;
    title = t("home.v5.hero.sync.reauthTitle", { store });
    body = date
      ? t("home.v5.hero.sync.reauthBody", { date })
      : t("home.v5.hero.sync.reauthBodyNoDate");
    actions = (
      <button
        type="button"
        className={primaryButtonClassName}
        onClick={onOpenConnections}
      >
        {t("home.v5.hero.sync.reconnect")}
      </button>
    );
  } else if (state.kind === "failed") {
    const store = t(getHomeV5StoreLabelKey(state.store));
    icon = <IconAlertTriangle size={20} aria-hidden />;
    title = t("home.v5.hero.sync.failedTitle", { store });
    body = t(getConnectionSyncFailureMessageKey(state.store, state.outcome));
    actions = (
      <button
        type="button"
        className={secondaryButtonClassName}
        onClick={() => onRetry(state.store)}
      >
        {t("home.v5.hero.sync.retry")}
      </button>
    );
  } else if (state.kind === "suggestion") {
    const store = t(getHomeV5StoreLabelKey(state.store));
    icon = <IconDeviceGamepad2 size={20} aria-hidden />;
    title =
      state.status === "planned"
        ? t("home.v5.hero.sync.suggestionStarted", { game: gameName ?? "" })
        : t("home.v5.hero.sync.suggestionReturned", { game: gameName ?? "" });
    body = t("home.v5.hero.sync.suggestionBody", {
      store,
      hours: state.hours,
      status: t(`library.status.${state.status}`),
    });
    actions = (
      <div className="flex items-start gap-2">
        <button
          type="button"
          className={primaryButtonClassName}
          onClick={onMoveToPlaying}
        >
          {t("home.v5.hero.sync.moveToPlaying")}
        </button>
        <button
          type="button"
          className={secondaryButtonClassName}
          onClick={onDismissSuggestion}
        >
          {t("home.v5.hero.sync.notNow")}
        </button>
      </div>
    );
  }

  if (!title) return null;

  const message = (
    <div className="flex min-w-0 items-center gap-3">
      <span className="shrink-0 text-muted">{icon}</span>
      <div className="flex min-w-0 flex-col gap-0.5">
        <p className="line-clamp-2 text-sm font-semibold leading-[1.4] text-foreground">
          {title}
        </p>
        <p className="line-clamp-2 text-[13px] leading-[1.4] text-muted">
          {body}
        </p>
      </div>
    </div>
  );

  return (
    <div
      className={cn(
        "flex max-w-full rounded-lg bg-paper-1 px-3.5 py-3",
        layout === "web" ? "w-[440px]" : "w-full",
        state.kind === "suggestion"
          ? "flex-col items-start gap-3"
          : "items-center gap-3",
      )}
      data-slot="home-v5-sync-card"
      data-state={state.kind}
    >
      {state.kind === "suggestion" ? (
        <div className="w-full">{message}</div>
      ) : (
        <div className="min-w-0 flex-1">{message}</div>
      )}
      {actions}
    </div>
  );
}
