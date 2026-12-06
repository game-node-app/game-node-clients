import { cn, Link } from "#@/util";
import { IconChevronRight } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { usePreferencesList } from "./CardRowContext";

interface Props {
  /** Glyph or image shown inside the leading tile. */
  icon?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  /** Muted value on the right (e.g. the current language), before the chevron. */
  value?: ReactNode;
  href?: string;
  onClick?: () => void;
  /** Replaces the chevron with custom controls (buttons, selects). */
  trailing?: ReactNode;
  /** Brand-tinted icon tile, matches `CardSection accent`. */
  accent?: boolean;
  /** Violet icon tile and text, matches `CardSection premium` (supporter entry points only). */
  premium?: boolean;
  /** Show the chevron on tappable rows. @default true */
  chevron?: boolean;
  /** Content rendered under the text inside the row (e.g. inline actions or alerts). */
  footer?: ReactNode;
  /** Rendered next to the row, outside its layout (modals owned by the row). */
  children?: ReactNode;
}

/**
 * Single Preferences row: icon tile, title/description, then a value, chevron or custom trailing
 * controls. The container comes from `PreferencesListContext` (plain markup on the web, IonItem
 * on mobile).
 */
const CardRow = ({
  icon,
  title,
  description,
  value,
  href,
  onClick,
  trailing,
  accent,
  premium,
  chevron = true,
  footer,
  children,
}: Props) => {
  const { Shell, resolveHref } = usePreferencesList();
  const interactive = href != undefined || onClick != undefined;
  const resolvedHref = href != undefined ? (resolveHref?.(href) ?? href) : href;

  const content = (
    <div className="flex w-full min-w-0 items-start gap-3 px-3.5 py-3">
      {icon != undefined && (
        <span
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-xl",
            premium
              ? "bg-premium text-on-brand"
              : accent
                ? "bg-brand text-on-brand-alt"
                : "bg-paper-4 text-dimmed-1",
          )}
        >
          {icon}
        </span>
      )}
      <div className="min-w-0 flex-1">
        <div className="flex min-h-10 items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="m-0 text-[15px] font-medium leading-5 text-[var(--gn-text)] [overflow-wrap:anywhere]">
              {title}
            </p>
            {description != undefined && (
              <p
                className={cn(
                  "m-0 mt-0.5 text-[13px] leading-4 [overflow-wrap:anywhere]",
                  premium ? "text-premium-text" : "text-dimmed-1",
                )}
              >
                {description}
              </p>
            )}
          </div>
          {value != undefined && (
            <span className="shrink-0 text-sm text-dimmed-1">{value}</span>
          )}
          {trailing}
          {interactive && chevron && trailing == undefined && (
            <IconChevronRight
              size={18}
              className={cn(
                "shrink-0",
                premium ? "text-premium-text" : "text-dimmed-1",
              )}
            />
          )}
        </div>
        {footer}
      </div>
    </div>
  );

  if (Shell) {
    return (
      <Shell href={resolvedHref} onClick={onClick} modal={children}>
        {content}
      </Shell>
    );
  }

  const rowClass = "gn-row block w-full text-left";

  return (
    <div className={rowClass}>
      {children}
      {resolvedHref != undefined ? (
        <Link
          href={resolvedHref}
          className="block text-inherit no-underline"
          onClick={onClick}
        >
          {content}
        </Link>
      ) : onClick != undefined ? (
        <div
          role="button"
          tabIndex={0}
          onClick={onClick}
          onKeyDown={(evt) => {
            if (evt.key === "Enter" || evt.key === " ") {
              evt.preventDefault();
              onClick();
            }
          }}
          className="cursor-pointer"
        >
          {content}
        </div>
      ) : (
        content
      )}
    </div>
  );
};

export { CardRow };
