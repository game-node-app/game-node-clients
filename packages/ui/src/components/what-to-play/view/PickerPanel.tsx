import { useOnMobile } from "#@/components/general/hooks/useOnMobile";
import { cn } from "#@/util";
import { Text } from "@mantine/core";
import { IconX } from "@tabler/icons-react";
import type { ReactNode } from "react";

export interface PickerPanelProps {
  title: string;
  subtitle?: string;
  /** Accessible name of the close icon button. */
  closeLabel: string;
  onClose: () => void;
  children: ReactNode;
  /** Footer strip content; callers decide the buttons. */
  footer?: ReactNode;
  className?: string;
  bodyClassName?: string;
  footerClassName?: string;
}

/**
 * Content frame shared by every picker step: header with the close action, a
 * scrollable body and an optional footer strip. It only lays out content — the
 * `Modal` itself is wired by the screen.
 */
const PickerPanel = ({
  title,
  subtitle,
  closeLabel,
  onClose,
  children,
  footer,
  className,
  bodyClassName,
  footerClassName,
}: PickerPanelProps) => {
  const onMobile = useOnMobile();

  return (
    <section
      className={cn(
        "flex w-full flex-col overflow-hidden bg-paper-0",
        // The mobile sheet already draws the modal surface: the panel fills it
        // (header on top, scrollable body, footer pinned) and only rounds the
        // top corners, without its own border.
        onMobile
          ? "h-full max-h-full rounded-t-2xl border-0"
          : "max-h-full rounded-2xl border border-solid border-line",
        className,
      )}
    >
      <header
        className={cn(
          "flex shrink-0 items-start gap-3 border-0 border-b border-solid border-line",
          onMobile ? "p-4" : "p-5",
        )}
      >
        <div className={"flex min-w-0 flex-1 flex-col gap-1"}>
          <Text
            component={"h2"}
            className={"text-[20px] font-medium leading-[1.2] text-foreground"}
          >
            {title}
          </Text>
          {subtitle && (
            <Text
              component={"p"}
              className={"text-[14px] leading-[1.43] text-dimmed"}
            >
              {subtitle}
            </Text>
          )}
        </div>
        <button
          type={"button"}
          aria-label={closeLabel}
          onClick={onClose}
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-lg border-0 bg-panel-raised text-dimmed transition-colors",
            "hover:text-foreground",
            "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
          )}
        >
          <IconX size={16} aria-hidden={true} />
        </button>
      </header>
      <div
        className={cn(
          "flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto",
          onMobile ? "p-4" : "p-5",
          bodyClassName,
        )}
      >
        {children}
      </div>
      {footer && (
        <footer
          className={cn(
            "flex shrink-0 flex-wrap items-center justify-between gap-2 border-0 border-t border-solid border-line bg-paper-7",
            onMobile
              ? "px-4 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))]"
              : "px-5 py-4",
            footerClassName,
          )}
        >
          {footer}
        </footer>
      )}
    </section>
  );
};

export { PickerPanel };
