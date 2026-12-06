/**
 * Shared class recipes of the "Estados" board. Kept in one place so the six
 * library states stay visually identical (surface, spacing, type scale and
 * button heights).
 */

export const LIBRARY_STATE_FRAME_CLASS =
  "flex w-full flex-col items-center justify-center gap-3.5 px-4 py-10 text-center";

export const LIBRARY_STATE_TITLE_CLASS =
  "text-base font-semibold text-nav-text";

export const LIBRARY_STATE_BODY_CLASS = "max-w-[330px] text-sm text-nav-muted";

export const LIBRARY_STATE_PRIMARY_BUTTON_CLASS =
  "inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-sm bg-brand px-4 text-sm font-semibold text-brand-filled-text transition-colors hover:bg-brand-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:cursor-not-allowed disabled:opacity-60";

export const LIBRARY_STATE_SECONDARY_BUTTON_CLASS =
  "inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-sm border border-nav-border bg-nav-raised px-4 text-sm font-medium text-nav-text transition-colors hover:bg-nav-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:cursor-not-allowed disabled:opacity-60";
