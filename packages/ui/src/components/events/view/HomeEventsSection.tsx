import { useSeasonEvents } from "#@/components/events/hooks/useSeasonEvents";
import { useMediaQueryValue } from "#@/components/general/hooks/useMediaQueryValue";
import { cn } from "#@/util";
import { Carousel } from "@mantine/carousel";
import { Stack, Title } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { EventCard, type EventCardKind } from "./EventCard";

/** Below `md` the cards become the mobile carousel (frame `5445:2032`). */
export const HOME_EVENTS_CAROUSEL_QUERY = "(max-width: 62em)";

/**
 * A Half card is 592 px; with the 16 px gap counted in the slide, two fill a
 * 1200 px column. Wider columns split evenly.
 */
const HALF_SLIDE_SIZE = "clamp(608px, 50%, 100%)";

/**
 * Raised round arrow over the peeking card. An inactive arrow keeps its slot
 * (`invisible`, not `hidden`) so "next" stays on the right edge.
 */
const DUO_CONTROL_CLASS =
  "border border-line bg-paper-5 text-foreground opacity-100 shadow-[0_6px_16px_color-mix(in_srgb,var(--gn-scrim)_55%,transparent)] data-[inactive]:invisible";

export interface HomeEventsSectionProps {
  className?: string;
}

const AWARDS_CARD_KIND: Record<string, EventCardKind> = {
  nominations: "awards-nominations",
  voting: "awards-voting",
  results: "awards-results",
};

/**
 * Single Home section of seasonal events (design §4, spec: Seção de eventos na
 * Home). It decides how many cards exist and their layout; each card owns its
 * variant data:
 *
 * - 0 cards: the section is not rendered at all (no empty gap);
 * - 1 card: Wide on web;
 * - 2 cards: Half + Half on web, Awards first, in a carousel so both keep the
 *   design's size when the column is narrower than two Half cards;
 * - below `md`: horizontal carousel with a 300 px card and a peek of the next
 *   (a single card fills the full width instead).
 *
 * It replaces the old `DynamicAwardsOverview`/`DynamicRecapOverview` blocks.
 */
export function HomeEventsSection({ className }: HomeEventsSectionProps) {
  const { t } = useTranslation();
  const season = useSeasonEvents();
  const isCarousel = useMediaQueryValue(HOME_EVENTS_CAROUSEL_QUERY, false);

  if (season.isLoading) {
    return null;
  }

  const kinds: EventCardKind[] = [];

  if (season.awardsEntry?.showHomeCard) {
    const awardsKind = AWARDS_CARD_KIND[season.awardsEntry.kind];
    if (awardsKind) {
      kinds.push(awardsKind);
    }
  }

  if (season.recapEntry) {
    kinds.push(
      season.recapEntry.kind === "live" ? "recap-live" : "recap-closed",
    );
  }

  if (kinds.length === 0) {
    return null;
  }

  const layout = isCarousel ? "carousel" : kinds.length === 1 ? "wide" : "duo";

  return (
    <section
      data-testid={"home-events-section"}
      data-layout={layout}
      aria-label={t("events.home.carouselLabel")}
      className={cn("w-full", className)}
    >
      <Stack gap={"sm"} className={"w-full"}>
        <Title
          order={2}
          fz={22}
          fw={700}
          lh={1.25}
          lts={"-0.01em"}
          c="var(--gn-text)"
        >
          {t("events.home.title")}
        </Title>
        {isCarousel ? (
          <Carousel
            data-testid={"home-events-carousel"}
            aria-label={t("events.home.carouselLabel")}
            slideSize={kinds.length === 1 ? "100%" : 300}
            slideGap={"md"}
            withControls={false}
            withIndicators
            emblaOptions={{ align: "start", slidesToScroll: 1 }}
            className={"w-full"}
          >
            {kinds.map((kind) => (
              <Carousel.Slide key={kind}>
                <EventCard kind={kind} layout={"mobile"} />
              </Carousel.Slide>
            ))}
          </Carousel>
        ) : kinds.length === 2 ? (
          // Two Half cards keep the design's 592 px; when the column is
          // narrower than both, the second one peeks and scrolls in.
          <Carousel
            data-testid={"home-events-duo"}
            aria-label={t("events.home.carouselLabel")}
            slideSize={HALF_SLIDE_SIZE}
            slideGap={"md"}
            withControls
            withIndicators={false}
            emblaOptions={{ align: "start", containScroll: "trimSnaps" }}
            controlSize={36}
            classNames={{ control: DUO_CONTROL_CLASS }}
            className={"w-full"}
          >
            {kinds.map((kind) => (
              <Carousel.Slide key={kind}>
                <EventCard kind={kind} layout={"half"} />
              </Carousel.Slide>
            ))}
          </Carousel>
        ) : (
          <EventCard kind={kinds[0]} layout={"wide"} />
        )}
      </Stack>
    </section>
  );
}
