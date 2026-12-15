import { cn } from "#@/util";
import { Text } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import type { EventCardLayout } from "./EventCard";
import { RecapMonthlyBars } from "./RecapMonthlyBars";

export interface RecapLiveArtProps {
  layout: EventCardLayout;
  hours: string | null;
  /** "em N jogos · até hoje" (live) or "em N jogos · 2026 fechado" (closed). */
  caption: string | null;
  monthlyPlaytimeSeconds: number[] | null | undefined;
  /** Highlights the current month and dashes the rest (live Recap only). */
  year: number | null;
  /**
   * Visitor teaser (V5 `w2-acontecendo`): the strip becomes faded decoration
   * with fixed bars and no data, hidden from assistive tech.
   */
  decorative?: boolean;
  className?: string;
}

/** Hours figure and tallest monthly bar of each `arte` frame of `5444:2410`. */
const SIZE: Record<
  EventCardLayout,
  { hours: number; caption: number; bar: number }
> = {
  wide: { hours: 72, caption: 14, bar: 90 },
  half: { hours: 52, caption: 12, bar: 76 },
  mobile: { hours: 40, caption: 12, bar: 32 },
};

/**
 * Numbers of the Retrospectiva cards (frames `5444:1950`, `5444:2135`,
 * `5444:2322`): the hours figure, its caption and the monthly strip pinned to
 * the bottom of the art.
 */
export function RecapLiveArt({
  layout,
  hours,
  caption,
  monthlyPlaytimeSeconds,
  year,
  decorative = false,
  className,
}: RecapLiveArtProps) {
  const { t } = useTranslation();
  const size = SIZE[layout];

  return (
    <div
      data-testid={"recap-live-art"}
      className={cn("flex h-full flex-col justify-between gap-3", className)}
    >
      <div>
        {hours && (
          <Text
            fz={size.hours}
            fw={700}
            lh={1}
            className={"tracking-[-0.03em] text-foreground"}
          >
            {t("events.card.recap.hours", { hours })}
          </Text>
        )}
        {caption && (
          <Text
            fz={size.caption}
            fw={500}
            lh={"normal"}
            className={"ml-0.5 mt-1.5 text-nav-muted"}
          >
            {caption}
          </Text>
        )}
      </div>
      <RecapMonthlyBars
        values={monthlyPlaytimeSeconds}
        year={year}
        maxBarHeight={size.bar}
        decorative={decorative}
      />
    </div>
  );
}
