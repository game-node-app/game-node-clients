import { IconPlus } from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import { cn } from "#@/util";

export interface FeedCreateButtonProps {
  onClick: () => void;
  className?: string;
}

/** Floating "create" button of the feed; sits above the mobile tab bar by default. */
export function FeedCreateButton({ onClick, className }: FeedCreateButtonProps) {
  const { t } = useTranslation();
  return (
    <button
      type={"button"}
      data-slot={"feed-create-button"}
      aria-label={t("feed.create.button")}
      onClick={onClick}
      className={cn(
        "focus-visible:ring-focus bg-brand text-brand-filled-text fixed right-4 bottom-[calc(88px+env(safe-area-inset-bottom,0px))] z-[110] inline-flex h-12 items-center gap-1.5 rounded-full pl-3.5 pr-[18px] text-[15px] font-semibold shadow-xl transition-transform active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 motion-reduce:transition-none",
        className,
      )}
    >
      <IconPlus size={20} aria-hidden />
      <span>{t("feed.create.button")}</span>
    </button>
  );
}
