import type { ReactNode } from "react";
import { Text } from "@mantine/core";
import { DailyModeArt, type DailyArtKind } from "#@/components/daily/view/DailyModeArt";
import { cn } from "#@/util/cn";
import { Link } from "#@/util/link";

interface SectionProps {
  title: string;
  /** Muted caption on the right of the title. */
  caption?: ReactNode;
  children: ReactNode;
  className?: string;
}

/**
 * A titled panel of the hub.
 */
const DailyHubSection = ({ title, caption, children, className }: SectionProps) => (
  <section
    className={cn(
      "flex flex-col gap-3 rounded-[14px] border border-solid bg-paper-7 p-4 sm:p-5",
      "border-line",
      className,
    )}
  >
    <div className={"flex items-center justify-between gap-3"}>
      <Text component={"h2"} fz={20} fw={700} c="var(--gn-text)" className={"m-0"}>
        {title}
      </Text>
      {caption}
    </div>
    {children}
  </section>
);

interface TileProps {
  href: string;
  art: DailyArtKind;
  title: string;
  description: string;
  /** Under the text: the call to action or the player's status. */
  aside?: ReactNode;
  /** Art above the text from `sm` up, instead of beside it. */
  poster?: boolean;
}

/** A link tile the art fills edge to edge. */
const DailyHubTile = ({ href, art, title, description, aside, poster }: TileProps) => (
  <Link
    href={href}
    className={cn(
      "relative flex min-h-[132px] min-w-0 flex-col justify-center overflow-hidden rounded-[14px] border border-solid border-line text-inherit no-underline transition-colors hover:border-line-strong",
      poster && "sm:min-h-[300px] sm:justify-end",
    )}
  >
    <DailyModeArt
      mode={art}
      crop
      className={"!absolute inset-0"}
      artClassName={cn(
        "!absolute right-0 top-0 !w-[44%] p-2",
        poster && "sm:left-0 sm:top-4 sm:!h-[132px] sm:!w-full sm:px-3 sm:py-0",
      )}
    />
    <span
      className={cn(
        "relative flex w-[62%] min-w-0 flex-1 flex-col items-start justify-center gap-1 bg-gradient-to-r from-brand-tint from-75% to-transparent p-4",
        poster &&
          "sm:w-full sm:flex-none sm:items-center sm:bg-gradient-to-t sm:from-brand-tint sm:from-70% sm:to-transparent sm:pt-6 sm:text-center",
      )}
    >
      <Text component={"span"} fz={17} fw={800} lh={1.2} c="var(--gn-text)">
        {title}
      </Text>
      <Text component={"span"} fz={12} lh={1.35} c={"var(--gn-text-subtle)"}>
        {description}
      </Text>
      {aside && <span className={"mt-1.5"}>{aside}</span>}
    </span>
  </Link>
);

/** The tile's call to action; the whole tile is the link. */
const DailyHubTileAction = ({ children }: { children: ReactNode }) => (
  <span
    className={
      "inline-flex h-8 items-center rounded-md bg-brand-5 px-4 text-[13px] font-bold text-on-brand"
    }
  >
    {children}
  </span>
);

export { DailyHubSection, DailyHubTile, DailyHubTileAction };
