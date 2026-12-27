import { Button } from "@mantine/core";
import { IconArrowRight } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { cn, Link } from "#@/util";

export type V5Layout = "web" | "mobile";

export interface V5SectionAction {
  /** Localized label; the arrow is an icon, a trailing " →" in old copy is dropped. */
  label: string;
  href?: string;
  onClick?: () => void;
  /** Draws a button instead of the quiet text link. */
  button?: "primary" | "secondary";
  /** Leading icon of a button; without it the button ends in an arrow. */
  icon?: ReactNode;
}

export interface V5SectionHeaderProps {
  title: string;
  layout: V5Layout;
  actions?: V5SectionAction[];
  /**
   * Main-column section (`section`, Figma 18/600 web / 16/600 mobile) or rail
   * header (`rail`, Figma 15/600 on both layouts with 12/500 actions).
   */
  size?: "section" | "rail";
}

/** Gap between the header row and the section content (Figma 16 / 12). */
export const V5_SECTION_CONTENT_GAP: Record<V5Layout, string> = {
  web: "gap-4",
  mobile: "gap-3",
};

/** Vertical rhythm of the sections inside the main column (Figma 48 / 12). */
export const V5_SECTION_STACK_GAP: Record<V5Layout, string> = {
  web: "gap-12",
  mobile: "gap-4",
};

const TRAILING_ARROW = /\s*→\s*$/;

const actionClassName = (layout: V5Layout, rail: boolean) =>
  cn(
    "inline-flex cursor-pointer items-center gap-1 whitespace-nowrap border-0 bg-transparent p-0 font-medium no-underline text-subtle hover:text-foreground",
    rail || layout === "mobile"
      ? "text-[12px] leading-[1.42]"
      : "text-[13px] leading-[1.42]",
  );

/**
 * Header shared by every Home V5 section: the section title on the left and
 * optional actions (links or buttons) on the right. Section: web 18/600 title
 * with 13/500 muted actions, mobile 16/600 with 12/500. Rail: web and mobile
 * 15/600 title with 12/500 muted actions.
 */
export function V5SectionHeader({
  title,
  layout,
  actions,
  size = "section",
}: V5SectionHeaderProps) {
  const rail = size === "rail";
  const visibleActions = (actions ?? []).filter(
    (action) => action.label.length > 0,
  );

  return (
    <div
      data-slot="home-v5-section-header"
      data-size={size}
      className={cn(
        "flex w-full items-center justify-between gap-3",
        rail
          ? layout === "web"
            ? "leading-[1.4]"
            : "leading-[1.42]"
          : layout === "web"
            ? "leading-[1.25]"
            : "leading-[1.42]",
      )}
    >
      <h2
        className={cn(
          // Truncation clips the box, so it needs room for descenders.
          "m-0 min-w-0 truncate leading-[1.4] font-semibold text-foreground",
          rail
            ? "text-[15px]"
            : layout === "web"
              ? "text-[18px]"
              : "text-[16px]",
        )}
      >
        {title}
      </h2>
      {visibleActions.length > 0 && (
        <div
          className={cn(
            "flex shrink-0 items-center",
            layout === "web" ? "gap-4" : "gap-3",
          )}
        >
          {visibleActions.map((action) => {
            if (action.button != null) {
              const button = (
                <Button
                  component={action.href != null ? "span" : "button"}
                  onClick={action.onClick}
                  size={layout === "web" ? "xs" : "compact-sm"}
                  variant={action.button === "primary" ? "filled" : "default"}
                  leftSection={action.icon}
                  rightSection={
                    action.icon == null ? (
                      <IconArrowRight size={14} stroke={2} aria-hidden />
                    ) : undefined
                  }
                >
                  {action.label.replace(TRAILING_ARROW, "")}
                </Button>
              );

              return action.href != null ? (
                <Link key={action.label} href={action.href}>
                  {button}
                </Link>
              ) : (
                <span key={action.label}>{button}</span>
              );
            }

            const label: ReactNode = (
              <>
                {action.label.replace(TRAILING_ARROW, "")}
                <IconArrowRight size={14} stroke={2} aria-hidden />
              </>
            );
            if (action.href != null) {
              return (
                <Link
                  key={action.label}
                  href={action.href}
                  className={actionClassName(layout, rail)}
                >
                  {label}
                </Link>
              );
            }

            return (
              <button
                key={action.label}
                type="button"
                onClick={action.onClick}
                className={actionClassName(layout, rail)}
              >
                {label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
