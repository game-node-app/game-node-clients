import { EventDeadlineDot } from "#@/assets/events/EventDeadlineDot";
import { EventGlow } from "#@/assets/events/EventGlow";
import { EventLiveDot } from "#@/assets/events/EventLiveDot";
import { cn } from "#@/util";
import { CUT_CORNERS } from "#@/components/general/cut/cutCorners";
import {
  Badge,
  Button,
  type ButtonProps,
  type PolymorphicComponentProps,
  Text,
  Title,
} from "@mantine/core";
import { useTranslation } from "@repo/locales";
import type { CSSProperties, ReactNode } from "react";
import type { EventCardLayout } from "./EventCard";

export interface EventCardShellProps {
  kind: string;
  layout: EventCardLayout;
  /**
   * The card's art: the 440×220 frame right of the text (Wide), the 196 px
   * column right of the text (Half) or the 176 px band on top (Mobile).
   */
  art?: ReactNode;
  /** Fill of the mobile band: brand tint (Awards) or raised (Retrospectiva). */
  band?: "brand" | "raised";
  children: ReactNode;
}

/**
 * Surface shared by every Home event card (`Home/Event Card`, `5444:2410`):
 * `#161616` surface, `#2a2a2a` border and the brand glow at the top-right.
 * - Wide: 1200×300, 39 px padding, text column and the 440×220 art frame,
 *   which scales down when the card is narrower than the design;
 * - Half: 592×328, 27 px padding, 308 px text column and 196 px art column;
 * - Mobile: the 300 px carousel card, a 176 px art band over the text.
 */
export function EventCardShell({
  kind,
  layout,
  art,
  band = "brand",
  children,
}: EventCardShellProps) {
  if (layout === "mobile") {
    return (
      <article
        data-testid={"event-card"}
        data-kind={kind}
        data-layout={layout}
        className={
          "relative flex h-full w-full flex-col overflow-hidden rounded-[18px] border border-line bg-paper-0"
        }
      >
        <div
          data-testid={"event-card-art"}
          data-slot={"event-card-band"}
          className={cn(
            "relative h-[176px] w-full shrink-0 overflow-hidden",
            band === "brand" ? "bg-brand-tint" : "bg-paper-5",
          )}
        >
          <div
            aria-hidden={"true"}
            data-slot={"decor-glow"}
            className={
              "pointer-events-none absolute -right-[110px] -top-[150px] size-[280px]"
            }
          >
            <EventGlow
              strength={0.28}
              className={"absolute -inset-[40%] size-[180%]"}
            />
          </div>
          {art}
        </div>
        <div className={"flex flex-1 flex-col gap-[18px] px-5 pb-5 pt-[18px]"}>
          {children}
        </div>
      </article>
    );
  }

  const isWide = layout === "wide";

  return (
    <article
      data-testid={"event-card"}
      data-kind={kind}
      data-layout={layout}
      className={cn(
        CUT_CORNERS,
        "relative flex h-full w-full overflow-hidden border border-line bg-paper-0",
        isWide ? "min-h-[300px]" : "min-h-[328px]",
      )}
    >
      <div
        aria-hidden={"true"}
        data-slot={"decor-glow"}
        className={cn(
          "pointer-events-none absolute",
          isWide
            ? "-right-[99px] -top-[301px] size-[560px]"
            : "-right-[119px] -top-[241px] size-[420px]",
        )}
      >
        <EventGlow className={"absolute -inset-[40%] size-[180%]"} />
      </div>
      <div
        className={cn(
          "relative flex w-full min-w-0 items-center gap-8",
          isWide ? "p-[39px]" : "p-[27px]",
        )}
      >
        <div
          className={cn(
            "flex min-w-0 flex-1 flex-col justify-between self-stretch",
            isWide ? "gap-5" : "gap-4",
          )}
        >
          {children}
        </div>
        {art != null &&
          (isWide ? (
            <div
              data-testid={"event-card-art"}
              className={
                "@container relative w-[clamp(260px,40%,440px)] shrink-0 self-center"
              }
            >
              {/* The 440×220 frame, scaled in steps to the column width. */}
              <div
                className={"relative w-full"}
                style={{ aspectRatio: "440 / 220" }}
              >
                <div
                  className={
                    "absolute left-1/2 top-1/2 h-[220px] w-[440px] -translate-x-1/2 -translate-y-1/2 scale-[0.59] @[290px]:scale-[0.66] @[330px]:scale-75 @[370px]:scale-[0.84] @[405px]:scale-[0.92] @[440px]:scale-100"
                  }
                >
                  {art}
                </div>
              </div>
            </div>
          ) : (
            <div
              data-testid={"event-card-art"}
              className={"relative h-[272px] w-[196px] shrink-0 self-center"}
            >
              {art}
            </div>
          ))}
      </div>
    </article>
  );
}

export interface EventCardEyebrowProps {
  children: ReactNode;
  /** Right-aligned element of the row, e.g. the deadline chip. */
  trailing?: ReactNode;
  /** The "ao-vivo" mark: only while the event still takes part (not results). */
  live?: boolean;
}

/** "ao-vivo" mark plus the uppercase event name, with an optional chip. */
export function EventCardEyebrow({
  children,
  trailing,
  live = true,
}: EventCardEyebrowProps) {
  return (
    <div
      className={"flex flex-wrap items-center justify-between gap-x-2 gap-y-2"}
    >
      <div className={"flex min-w-0 items-center gap-2"}>
        {live && <EventLiveDot className={"shrink-0"} />}
        <Text
          fz={12}
          fw={700}
          lh={"normal"}
          className={"uppercase tracking-[0.06em] text-brand-3"}
        >
          {children}
        </Text>
      </div>
      {trailing}
    </div>
  );
}

const HEADLINE_SIZE: Record<EventCardLayout, { fz: number; lh: string }> = {
  wide: { fz: 40, lh: "46px" },
  half: { fz: 26, lh: "32px" },
  mobile: { fz: 22, lh: "28px" },
};

const DESCRIPTION_SIZE: Record<EventCardLayout, { fz: number; lh: string }> = {
  wide: { fz: 16, lh: "24px" },
  half: { fz: 14, lh: "21px" },
  mobile: { fz: 14, lh: "20px" },
};

export interface EventCardHeadlineProps {
  layout: EventCardLayout;
  children: ReactNode;
}

/** 40/46 (Wide), 26/32 (Half) and 22/28 (Mobile) headline. */
export function EventCardHeadline({
  layout,
  children,
}: EventCardHeadlineProps) {
  return (
    <Title
      order={3}
      fz={HEADLINE_SIZE[layout].fz}
      lh={HEADLINE_SIZE[layout].lh}
      fw={700}
      className={"tracking-[-0.01em] text-foreground"}
    >
      {children}
    </Title>
  );
}

/** 16/24 (Wide) or 14/21 body copy, in the secondary text tone. */
export function EventCardDescription({
  layout = "half",
  children,
  className,
}: {
  layout?: EventCardLayout;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Text
      fz={DESCRIPTION_SIZE[layout].fz}
      lh={DESCRIPTION_SIZE[layout].lh}
      className={cn("text-nav-muted", className)}
    >
      {children}
    </Text>
  );
}

export interface EventCardContentProps {
  layout: EventCardLayout;
  /** Event name; `live` adds the "ao-vivo" mark. */
  eyebrow: ReactNode;
  live?: boolean;
  /** Deadline chip: beside the eyebrow (Wide/Half), above the CTAs (Mobile). */
  chip?: ReactNode;
  headline?: ReactNode;
  description?: ReactNode;
  /** Timeline, ballot progress or numbers between the copy and the CTAs. */
  details?: ReactNode;
  primary: ReactNode;
  secondary?: ReactNode;
  /** Small muted line after the CTAs, only in Wide ("+1000 XP …"). */
  note?: ReactNode;
}

/**
 * Text and actions of an event card (`conteúdo`): the copy block on top and
 * the action block at the bottom. Wide and Half keep the CTAs in a row; the
 * mobile card stacks them full width.
 */
export function EventCardContent({
  layout,
  eyebrow,
  live = true,
  chip,
  headline,
  description,
  details,
  primary,
  secondary,
  note,
}: EventCardContentProps) {
  const isMobile = layout === "mobile";

  return (
    <>
      <div
        className={cn(
          "flex flex-col",
          layout === "wide" ? "gap-[14px]" : "gap-[10px]",
        )}
      >
        <EventCardEyebrow live={live} trailing={isMobile ? undefined : chip}>
          {eyebrow}
        </EventCardEyebrow>
        {headline && (
          <EventCardHeadline layout={layout}>{headline}</EventCardHeadline>
        )}
        {description && (
          <EventCardDescription layout={layout}>
            {description}
          </EventCardDescription>
        )}
      </div>
      <div
        className={cn(
          "flex flex-col",
          layout === "wide" ? "gap-5" : "gap-4",
          isMobile && "mt-auto",
        )}
      >
        {isMobile && chip ? <div className={"flex"}>{chip}</div> : null}
        {details}
        {isMobile ? (
          <div className={"flex flex-col gap-1 [&>*]:w-full"}>
            {primary}
            {secondary}
          </div>
        ) : (
          <div className={"flex flex-wrap items-center gap-2"}>
            {primary}
            {secondary}
            {layout === "wide" && note ? (
              <Text fz={12} fw={500} lh={"normal"} className={"text-dimmed-1"}>
                {note}
              </Text>
            ) : null}
          </div>
        )}
      </div>
    </>
  );
}

export interface EventCardBallotProgressProps {
  voted: number;
  total: number;
  /** 0–100. */
  value: number;
}

/** `progresso` of the voting card: "Sua cédula · N de M" over a 6 px track. */
export function EventCardBallotProgress({
  voted,
  total,
  value,
}: EventCardBallotProgressProps) {
  const { t } = useTranslation();
  const count = t("events.card.awards.votingProgressCount", { voted, total });

  return (
    <div
      data-testid={"event-card-ballot-progress"}
      className={"flex flex-col gap-2"}
    >
      <div className={"flex items-start justify-between gap-2"}>
        <Text fz={12} fw={500} lh={"normal"} className={"text-nav-muted"}>
          {t("events.card.awards.votingProgressLabel")}
        </Text>
        <Text fz={12} fw={600} lh={"normal"} className={"text-foreground"}>
          {count}
        </Text>
      </div>
      <div
        role={"progressbar"}
        aria-label={t("events.card.awards.votingProgressLabel")}
        aria-valuetext={count}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(value)}
        className={"h-1.5 w-full overflow-hidden rounded-[3px] bg-line-strong"}
      >
        <div
          className={"h-full rounded-[3px] bg-brand-5"}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}

const PRIMARY_BUTTON_STYLE = {
  "--button-height": "48px",
  "--button-padding-x": "22px",
  "--button-fz": "15px",
  "--button-radius": "10px",
  "--button-color": "var(--gn-brand-filled-text)",
} as CSSProperties;

const SECONDARY_BUTTON_STYLE = {
  "--button-height": "48px",
  "--button-padding-x": "22px",
  "--button-fz": "15px",
  "--button-radius": "10px",
  "--button-color": "var(--gn-text)",
} as CSSProperties;

type EventCardButtonProps = PolymorphicComponentProps<"button", ButtonProps> & {
  tone?: "primary" | "secondary";
};

/**
 * 48 px / 10 px radius card button (`Button / …`, `5408:680`). The primary is
 * the brand fill with dark text; the secondary is the borderless ghost.
 */
export function EventCardButton({
  tone = "primary",
  style,
  ...props
}: EventCardButtonProps) {
  const isPrimary = tone === "primary";

  return (
    <Button
      variant={isPrimary ? "filled" : "subtle"}
      color={isPrimary ? undefined : "gray"}
      style={{
        ...(isPrimary ? PRIMARY_BUTTON_STYLE : SECONDARY_BUTTON_STYLE),
        ...style,
      }}
      {...props}
    />
  );
}

/** `Chip / prazo`: the "Fecha amanhã" pill with its 6 px dot. */
export function EventCardDeadline({ children }: { children: ReactNode }) {
  return (
    <Badge
      variant={"light"}
      leftSection={<EventDeadlineDot />}
      style={
        {
          "--badge-height": "24px",
          "--badge-fz": "12px",
          "--badge-padding-x": "10px",
        } as CSSProperties
      }
      className={"shrink-0 tracking-[0.06em]"}
    >
      {children}
    </Badge>
  );
}
