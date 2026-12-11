import type { ReactNode } from "react";
import { cn } from "#@/util";
import { useTranslation } from "@repo/locales";
import { IconBuilding, IconRefresh } from "@tabler/icons-react";

function StateShell({ children }: { children: ReactNode }) {
  return (
    <section
      className="flex w-full flex-col items-center justify-center gap-4 overflow-clip rounded-2xl bg-paper-0 px-6 py-20 text-center max-lg:min-h-[60vh] max-lg:bg-transparent max-lg:px-0 max-lg:py-6"
      data-slot="company-state"
    >
      {children}
    </section>
  );
}

function StateIcon({ children }: { children: ReactNode }) {
  return (
    <div className="flex size-16 items-center justify-center rounded-full bg-paper-8 text-dimmed-2">
      {children}
    </div>
  );
}

export interface CompanyStateActionsProps {
  onBack: () => void;
  onExplore: () => void;
}

/** 404 of the company page (design E-D5): the link is broken or the company is gone. */
export function CompanyNotFound({
  onBack,
  onExplore,
  title,
  description,
}: CompanyStateActionsProps & { title?: string; description?: string }) {
  const { t } = useTranslation();

  return (
    <StateShell>
      <StateIcon>
        <IconBuilding size={24} aria-hidden stroke={1.5} />
      </StateIcon>
      <h1 className="text-[20px] leading-[normal] font-semibold text-foreground">
        {title ?? t("company.notFound.title")}
      </h1>
      <p className="max-w-[440px] text-[14px] leading-[20px] text-dimmed-2">
        {description ?? t("company.notFound.description")}
      </p>
      <div className="flex w-full max-w-[440px] flex-col items-stretch justify-center gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <button
          type="button"
          onClick={onExplore}
          className="flex h-11 items-center justify-center rounded-lg bg-brand px-5 text-[14px] font-medium text-brand-filled-text sm:w-auto"
        >
          {t("company.notFound.explore")}
        </button>
        <button
          type="button"
          onClick={onBack}
          className="flex h-11 items-center justify-center rounded-lg border border-line bg-paper-8 px-5 text-[14px] font-medium text-foreground transition-colors hover:bg-panel-raised sm:w-auto"
        >
          {t("company.notFound.back")}
        </button>
      </div>
    </StateShell>
  );
}

/** Error state (design E-D6): any failure other than a 404, retried in place. */
export function CompanyLoadError({
  onRetry,
  isRetrying,
  title,
  description,
}: {
  onRetry: () => void;
  isRetrying?: boolean;
  title?: string;
  description?: string;
}) {
  const { t } = useTranslation();

  return (
    <StateShell>
      <StateIcon>
        <IconRefresh size={24} aria-hidden stroke={1.5} />
      </StateIcon>
      <h1 className="text-[20px] leading-[normal] font-semibold text-foreground">
        {title ?? t("company.error.title")}
      </h1>
      <p className="max-w-[440px] text-[14px] leading-[20px] text-dimmed-2">
        {description ?? t("company.error.description")}
      </p>
      <button
        type="button"
        onClick={onRetry}
        disabled={isRetrying}
        className={cn(
          "flex h-11 w-full max-w-[440px] items-center justify-center rounded-lg bg-brand px-5",
          "text-[14px] font-medium text-brand-filled-text disabled:opacity-60",
        )}
      >
        {t("company.error.retry")}
      </button>
    </StateShell>
  );
}

function SkeletonBlock({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn("animate-pulse rounded-md bg-paper-8", className)}
    />
  );
}

/**
 * Loading state of the company page (design E-D3): the hero, the about and
 * games cards and the side column as skeletons, so the layout does not jump.
 */
export function CompanyPageSkeleton() {
  return (
    <div
      className="flex w-full flex-col gap-4"
      data-slot="company-skeleton"
      aria-busy="true"
    >
      {/* Mobile (design E-M5): band, identity, counts, about and the grid. */}
      <div className="flex w-full flex-col gap-4 lg:hidden">
        <div className="relative h-[232px] w-full overflow-clip bg-paper-7 max-lg:mx-[calc(50%-50vw)] max-lg:w-screen">
          <SkeletonBlock className="absolute top-[124px] left-4 size-[88px] rounded-xl" />
          <div className="absolute top-[132px] right-4 left-[120px] flex flex-col gap-3">
            <SkeletonBlock className="h-3 w-32" />
            <SkeletonBlock className="h-7 w-3/4" />
            <SkeletonBlock className="h-6 w-40 rounded-full" />
          </div>
        </div>
        <div className="rounded-2xl bg-paper-0 px-4 py-3.5">
          <div className="flex items-start justify-between gap-4">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="flex flex-col gap-2">
                <SkeletonBlock className="h-7 w-10" />
                <SkeletonBlock className="h-3 w-20" />
              </div>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-3 rounded-2xl bg-paper-0 p-4">
          <SkeletonBlock className="h-5 w-20" />
          <SkeletonBlock className="h-4 w-full" />
          <SkeletonBlock className="h-4 w-full" />
          <SkeletonBlock className="h-4 w-3/5" />
        </div>
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <SkeletonBlock className="h-5 w-24" />
            <SkeletonBlock className="h-4 w-16" />
          </div>
          <SkeletonBlock className="h-10 w-full rounded-[10px]" />
          <div className="grid grid-cols-3 gap-x-2 gap-y-4">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="flex w-full flex-col gap-2">
                <SkeletonBlock className="aspect-[264/354] rounded-lg" />
                <SkeletonBlock className="h-3.5 w-4/5" />
                <SkeletonBlock className="h-3 w-1/3" />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="relative hidden h-[300px] w-full overflow-clip rounded-2xl bg-paper-0 lg:block">
        <SkeletonBlock className="absolute top-10 left-8 size-40 rounded-2xl" />
        <div className="absolute top-10 left-[224px] flex w-[420px] max-w-[calc(100%-260px)] flex-col gap-3">
          <SkeletonBlock className="h-4 w-72" />
          <SkeletonBlock className="h-12 w-full" />
          <SkeletonBlock className="h-7 w-64 rounded-full" />
          <div className="flex gap-8 pt-2.5">
            <SkeletonBlock className="h-9 w-16" />
            <SkeletonBlock className="h-9 w-16" />
            <SkeletonBlock className="h-9 w-16" />
          </div>
        </div>
        <div className="absolute top-10 right-8 flex gap-2">
          <SkeletonBlock className="h-11 w-32 rounded-lg" />
          <SkeletonBlock className="size-11 rounded-lg" />
        </div>
      </div>

      <div className="hidden gap-4 lg:flex lg:flex-row lg:items-start lg:gap-6">
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <div className="flex flex-col gap-3 rounded-2xl bg-paper-0 p-6">
            <SkeletonBlock className="h-5 w-20" />
            <SkeletonBlock className="h-4 w-full" />
            <SkeletonBlock className="h-4 w-full" />
            <SkeletonBlock className="h-4 w-3/5" />
          </div>
          <div className="flex flex-col gap-4 rounded-2xl bg-paper-0 p-6">
            <div className="flex items-center justify-between">
              <SkeletonBlock className="h-5 w-24" />
              <SkeletonBlock className="h-4 w-40" />
            </div>
            <SkeletonBlock className="h-10 w-72 rounded-[10px]" />
            <div className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 lg:grid-cols-5">
              {Array.from({ length: 10 }).map((_, index) => (
                <div key={index} className="flex w-full flex-col gap-2">
                  <SkeletonBlock className="aspect-[264/354] rounded-lg" />
                  <SkeletonBlock className="h-4 w-4/5" />
                  <SkeletonBlock className="h-3 w-1/3" />
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="flex w-full flex-col gap-4 lg:w-[360px] lg:shrink-0">
          <div className="flex flex-col gap-3 rounded-2xl bg-paper-0 p-6">
            <SkeletonBlock className="h-5 w-24" />
            <SkeletonBlock className="h-4 w-2/5" />
            <SkeletonBlock className="h-6 w-3/5" />
            <SkeletonBlock className="h-4 w-2/5" />
            <SkeletonBlock className="h-6 w-3/5" />
          </div>
          <div className="flex flex-col gap-3 rounded-2xl bg-paper-0 p-6">
            <SkeletonBlock className="h-5 w-28" />
            <div className="flex gap-2">
              <SkeletonBlock className="h-9 w-36 rounded-full" />
              <SkeletonBlock className="h-9 w-28 rounded-full" />
            </div>
          </div>
          <div className="flex flex-col gap-3 rounded-2xl bg-paper-0 p-6">
            <SkeletonBlock className="h-5 w-32" />
            <SkeletonBlock className="h-[60px] w-full rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
}
