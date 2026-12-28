import type { CSSProperties, ReactNode } from "react";
import { useTranslation } from "@repo/locales";
import type { DuelCard } from "#@/components/daily/duel/useWordSearchDuel";
import { cn } from "#@/util/cn";
import classes from "./duel.module.css";

type Kind = "attack" | "defense" | "help" | "joker";

/** What each card is, and how hard a word has to be to deal it. */
export const DUEL_CARD_INFO: Record<DuelCard, { kind: Kind; power: number }> = {
  fog: { kind: "attack", power: 1 },
  hint: { kind: "help", power: 1 },
  antidote: { kind: "defense", power: 1 },
  freeze: { kind: "attack", power: 2 },
  blank: { kind: "attack", power: 2 },
  shield: { kind: "defense", power: 2 },
  compass: { kind: "help", power: 2 },
  spin: { kind: "attack", power: 2 },
  shuffle: { kind: "joker", power: 3 },
  mirror: { kind: "defense", power: 3 },
};

const KIND_COLORS: Record<Kind, string> = {
  attack: "var(--gn-status-danger-strong)",
  defense: "var(--gn-status-success-text)",
  help: "var(--gn-category-news)",
  joker: "var(--gn-premium)",
};

export const duelCardStyle = (card: DuelCard) =>
  ({ "--card": KIND_COLORS[DUEL_CARD_INFO[card].kind] }) as CSSProperties;

/**
 * Pixel-art illustrations on a 32x20 grid matching `DailyModeArt`: four brand
 * tones over a `brand-tint` panel, with transparent cutouts so light themes
 * such as Ruins keep crisp separation.
 */
const ART: Record<DuelCard, ReactNode> = {
  fog: (
    <g shapeRendering={"crispEdges"}>
      <path
        d={
          "M10 1h1v2h-1zM6 7h1v1h-1zM4 8h1v1h-1zM29 10h1v1h-1zM11 11h18v1h-18zM5 15h15v1h-15zM29 15h1v1h-1zM24 16h5v1h-5z"
        }
        className={"fill-brand-9"}
      />
      <path
        d={
          "M3 1h2v1h-2zM6 1h2v1h-2zM9 1h1v2h-1zM3 2h1v1h-1zM6 2h1v1h-1zM3 4h2v1h-2zM6 4h2v1h-2zM9 4h1v1h-1zM3 5h1v1h-1zM6 5h1v1h-1zM3 7h2v1h-2zM3 8h1v1h-1zM23 8h3v1h-3zM17 9h10v1h-10zM29 9h1v1h-1zM10 10h19v1h-19zM20 14h1v1h-1zM24 15h5v1h-5zM2 16h1v1h-1z"
        }
        className={"fill-brand-7"}
      />
      <path
        d={
          "M4 2h1v1h-1zM7 2h1v1h-1zM21 3h3v1h-3zM1 4h1v1h-1zM18 4h7v1h-7zM4 5h1v1h-1zM7 5h1v1h-1zM16 5h10v1h-10zM14 6h14v1h-14zM12 7h17v1h-17zM11 8h12v1h-12zM26 8h3v1h-3zM10 9h7v1h-7zM27 9h2v1h-2zM5 14h15v1h-15zM24 14h5v1h-5zM23 15h1v1h-1zM29 17h1v1h-1z"
        }
        className={"fill-brand-5"}
      />
      <path
        d={
          "M18 2h6v1h-6zM18 3h3v1h-3zM24 3h2v1h-2zM29 3h1v1h-1zM15 4h3v1h-3zM25 4h1v1h-1zM12 5h4v1h-4zM26 5h2v1h-2zM11 6h3v1h-3zM28 6h1v1h-1zM10 7h2v1h-2zM29 7h1v2h-1zM10 8h1v1h-1zM1 9h1v1h-1zM5 13h15v1h-15zM4 14h1v1h-1z"
        }
        className={"fill-brand-3"}
      />
    </g>
  ),
  hint: (
    <g shapeRendering={"crispEdges"}>
      <path
        d={
          "M9 11h2v1h-2zM19 11h10v1h-10zM6 12h5v1h-5zM9 13h2v1h-2zM27 13h3v2h-3zM7 14h3v1h-3z"
        }
        className={"fill-brand-9"}
      />
      <path
        d={
          "M28 4h1v7h-1zM12 5h1v3h-1zM11 8h1v1h-1zM10 9h1v2h-1zM6 11h3v1h-3zM6 13h3v1h-3zM23 13h3v2h-3zM3 15h1v1h-1zM28 16h1v1h-1z"
        }
        className={"fill-brand-7"}
      />
      <path
        d={
          "M8 3h3v1h-3zM7 4h5v1h-5zM30 4h1v1h-1zM6 5h1v4h-1zM10 5h2v3h-2zM10 8h1v1h-1zM2 9h1v1h-1zM7 9h1v2h-1zM9 9h1v2h-1zM19 13h3v2h-3z"
        }
        className={"fill-brand-5"}
      />
      <path
        d={
          "M8 0h1v2h-1zM2 1h1v1h-1zM14 1h1v1h-1zM3 2h1v1h-1zM6 2h5v1h-5zM13 2h1v1h-1zM5 3h3v1h-3zM11 3h1v1h-1zM19 3h9v1h-9zM4 4h3v1h-3zM12 4h1v1h-1zM18 4h10v1h-10zM1 5h1v2h-1zM4 5h2v3h-2zM18 5h3v1h-3zM25 5h3v1h-3zM8 6h1v2h-1zM18 6h2v4h-2zM21 6h4v1h-4zM26 6h2v4h-2zM5 8h1v1h-1zM21 8h4v2h-4zM6 9h1v2h-1zM18 10h10v1h-10zM30 10h1v1h-1z"
        }
        className={"fill-brand-3"}
      />
    </g>
  ),
  freeze: (
    <g shapeRendering={"crispEdges"}>
      <path
        d={
          "M3 5h1v1h-1zM29 6h1v1h-1zM25 8h1v2h-1zM21 10h1v1h-1zM24 10h1v1h-1zM22 11h1v1h-1zM3 12h1v1h-1zM22 12h2v1h-2zM21 13h2v1h-2zM29 13h1v1h-1zM17 14h1v1h-1zM17 15h2v1h-2zM16 16h1v1h-1z"
        }
        className={"fill-brand-9"}
      />
      <path
        d={
          "M17 2h2v1h-2zM17 3h1v2h-1zM22 4h1v1h-1zM2 5h1v1h-1zM17 5h2v1h-2zM22 5h2v1h-2zM29 5h1v1h-1zM17 6h1v2h-1zM21 6h2v1h-2zM28 6h1v1h-1zM20 7h2v1h-2zM24 7h1v1h-1zM17 8h2v2h-2zM23 8h2v2h-2zM13 10h1v1h-1zM17 10h1v2h-1zM19 10h2v1h-2zM3 11h1v1h-1zM12 11h1v1h-1zM20 11h2v2h-2zM2 12h1v1h-1zM10 12h2v1h-2zM17 12h2v1h-2zM9 13h2v1h-2zM17 13h1v1h-1zM28 13h1v1h-1zM16 14h1v2h-1zM4 15h1v1h-1zM28 15h1v1h-1zM15 16h1v1h-1z"
        }
        className={"fill-brand-7"}
      />
      <path
        d={
          "M16 1h1v2h-1zM28 2h1v1h-1zM15 3h2v5h-2zM3 4h1v1h-1zM10 4h1v1h-1zM21 4h1v1h-1zM10 5h2v1h-2zM20 5h2v1h-2zM28 5h1v1h-1zM11 6h2v1h-2zM19 6h2v1h-2zM12 7h2v1h-2zM18 7h2v1h-2zM9 8h4v1h-4zM19 8h4v2h-4zM7 9h6v1h-6zM7 10h1v1h-1zM12 10h1v1h-1zM15 10h2v4h-2zM18 10h1v1h-1zM2 11h1v1h-1zM11 11h1v1h-1zM19 11h1v1h-1zM9 12h1v1h-1zM29 12h1v1h-1zM15 14h1v1h-1zM14 15h2v1h-2z"
        }
        className={"fill-brand-5"}
      />
      <path
        d={
          "M15 1h1v1h-1zM4 2h1v1h-1zM13 2h3v1h-3zM14 3h1v2h-1zM2 4h1v1h-1zM9 4h1v1h-1zM8 5h2v1h-2zM13 5h2v1h-2zM9 6h2v1h-2zM14 6h1v2h-1zM7 7h1v1h-1zM10 7h2v1h-2zM6 8h3v1h-3zM13 8h2v2h-2zM6 9h1v1h-1zM10 10h2v1h-2zM14 10h1v2h-1zM9 11h2v1h-2zM8 12h1v1h-1zM13 12h2v1h-2zM28 12h1v1h-1zM14 13h1v2h-1zM13 15h1v1h-1z"
        }
        className={"fill-brand-3"}
      />
    </g>
  ),
  blank: (
    <g shapeRendering={"crispEdges"}>
      <path
        d={
          "M19 3h1v5h-1zM28 11h1v2h-1zM24 13h1v1h-1zM29 13h1v1h-1zM4 14h13v1h-13zM22 14h2v1h-2zM28 14h2v1h-2z"
        }
        className={"fill-brand-9"}
      />
      <path
        d={
          "M19 2h1v1h-1zM5 3h14v1h-14zM5 4h1v9h-1zM18 4h1v4h-1zM1 5h1v1h-1zM29 8h1v1h-1zM28 9h1v1h-1zM27 10h1v3h-1zM30 10h1v1h-1zM7 11h2v1h-2zM11 11h1v1h-1zM7 12h1v1h-1zM24 12h1v1h-1zM5 13h12v1h-12zM23 13h1v1h-1zM28 13h1v1h-1zM21 14h1v1h-1zM27 14h1v1h-1zM7 16h1v1h-1z"
        }
        className={"fill-brand-7"}
      />
      <path
        d={
          "M22 1h1v1h-1zM4 2h15v1h-15zM4 3h1v11h-1zM24 5h1v1h-1zM7 8h4v2h-4zM12 8h2v1h-2zM16 8h1v1h-1zM23 8h2v1h-2zM27 8h2v1h-2zM12 9h1v1h-1zM24 9h4v1h-4zM25 10h2v1h-2zM23 11h4v1h-4zM23 12h1v1h-1zM26 12h1v1h-1zM22 13h1v1h-1zM26 13h2v1h-2zM28 16h1v1h-1z"
        }
        className={"fill-brand-5"}
      />
      <path
        d={
          "M4 1h15v1h-15zM3 2h1v12h-1zM29 3h1v1h-1zM7 5h7v2h-7zM15 5h1v1h-1zM21 7h3v1h-3zM27 7h3v1h-3zM21 8h2v1h-2zM26 8h1v1h-1zM22 9h2v1h-2zM23 10h2v1h-2zM22 11h1v2h-1zM21 13h1v1h-1zM2 14h1v1h-1z"
        }
        className={"fill-brand-3"}
      />
    </g>
  ),
  shield: (
    <g shapeRendering={"crispEdges"}>
      <path
        d={
          "M21 2h2v1h-2zM22 3h2v1h-2zM23 4h1v7h-1zM22 11h1v2h-1zM21 13h1v2h-1zM20 15h1v1h-1zM18 16h2v1h-2zM15 17h4v1h-4z"
        }
        className={"fill-brand-9"}
      />
      <path
        d={
          "M17 1h4v2h-4zM21 3h1v1h-1zM19 4h2v4h-2zM22 4h1v7h-1zM16 9h1v1h-1zM18 9h3v1h-3zM17 10h4v1h-4zM26 10h1v1h-1zM17 11h3v2h-3zM21 11h1v2h-1zM3 13h1v1h-1zM17 13h2v1h-2zM20 13h1v2h-1zM17 14h1v1h-1zM19 15h1v1h-1zM15 16h3v1h-3z"
        }
        className={"fill-brand-7"}
      />
      <path
        d={
          "M15 1h2v1h-2zM13 2h4v1h-4zM10 3h1v1h-1zM28 3h1v1h-1zM9 4h1v7h-1zM17 4h2v3h-2zM2 6h1v1h-1zM18 7h1v1h-1zM16 8h1v1h-1zM11 9h3v1h-3zM15 9h1v1h-1zM11 10h4v1h-4zM10 11h1v2h-1zM12 11h3v2h-3zM11 13h1v2h-1zM13 13h2v1h-2zM14 14h1v1h-1zM27 14h1v1h-1zM12 15h1v1h-1zM13 16h2v2h-2z"
        }
        className={"fill-brand-5"}
      />
      <path
        d={
          "M11 1h4v1h-4zM3 2h1v1h-1zM9 2h4v1h-4zM8 3h2v1h-2zM8 4h1v7h-1zM11 4h4v3h-4zM11 7h3v1h-3zM15 7h2v1h-2zM27 7h1v1h-1zM15 8h1v1h-1zM5 9h1v1h-1zM9 11h1v2h-1zM10 13h1v2h-1zM11 15h1v1h-1zM12 16h1v1h-1z"
        }
        className={"fill-brand-3"}
      />
    </g>
  ),
  shuffle: (
    <g shapeRendering={"crispEdges"}>
      <path
        d={
          "M19 6h1v1h-1zM21 6h1v1h-1zM18 10h3v1h-3zM17 11h1v1h-1zM13 13h1v1h-1zM12 14h1v1h-1zM6 15h6v1h-6z"
        }
        className={"fill-brand-9"}
      />
      <path
        d={
          "M17 1h1v1h-1zM16 2h1v2h-1zM22 3h1v1h-1zM16 4h2v1h-2zM20 4h3v1h-3zM18 5h4v1h-4zM16 6h1v1h-1zM18 6h1v1h-1zM20 6h1v1h-1zM22 7h1v1h-1zM21 8h3v1h-3zM17 9h8v1h-8zM16 10h2v1h-2zM21 10h3v1h-3zM16 11h1v1h-1zM22 11h1v1h-1zM12 12h1v1h-1zM11 13h2v1h-2zM6 14h6v1h-6zM23 15h1v1h-1zM22 16h1v1h-1zM27 18h1v1h-1z"
        }
        className={"fill-brand-7"}
      />
      <path
        d={
          "M16 1h1v1h-1zM29 1h1v1h-1zM15 2h1v2h-1zM9 3h2v1h-2zM21 3h1v1h-1zM9 4h3v1h-3zM14 4h2v1h-2zM10 5h8v1h-8zM11 6h1v1h-1zM13 6h1v1h-1zM15 6h1v1h-1zM17 6h1v1h-1zM6 9h6v1h-6zM11 10h2v1h-2zM3 11h1v1h-1zM12 11h2v1h-2zM13 12h2v1h-2zM14 13h2v1h-2zM23 13h1v1h-1zM15 14h2v1h-2zM22 14h3v1h-3zM16 15h5v1h-5zM22 15h1v1h-1z"
        }
        className={"fill-brand-5"}
      />
      <path
        d={
          "M15 0h2v1h-2zM2 1h1v1h-1zM14 1h2v1h-2zM1 2h3v1h-3zM7 2h2v2h-2zM23 2h2v2h-2zM2 3h1v1h-1zM10 6h1v1h-1zM12 6h1v1h-1zM14 6h1v1h-1zM6 8h6v1h-6zM28 8h1v1h-1zM12 9h1v1h-1zM27 9h3v1h-3zM13 10h1v1h-1zM28 10h1v1h-1zM14 11h1v1h-1zM15 12h1v1h-1zM22 12h1v1h-1zM16 13h1v1h-1zM21 13h2v1h-2zM17 14h5v1h-5zM21 15h1v1h-1zM3 17h1v1h-1z"
        }
        className={"fill-brand-3"}
      />
    </g>
  ),
  antidote: (
    <g shapeRendering={"crispEdges"}>
      <path
        d={
          "M27 2h1v1h-1zM3 3h1v1h-1zM7 8h1v1h-1zM29 13h1v1h-1zM2 14h1v1h-1zM9 16h15v1h-15zM9 17h15v1h-15z"
        }
        className={"fill-brand-7"}
      />
      <path
        d={
          "M14 3h4v1h-4zM14 4h4v1h-4zM14 5h4v1h-4zM14 6h4v1h-4zM14 7h5v1h-5zM13 8h7v1h-7zM12 9h3v1h-3zM17 9h4v1h-4zM11 10h4v1h-4zM17 10h5v1h-5zM10 11h3v1h-3zM19 11h4v1h-4zM9 12h4v1h-4zM19 12h5v1h-5zM9 13h6v1h-6zM17 13h7v1h-7zM9 14h6v1h-6zM17 14h7v1h-7zM9 15h15v1h-15z"
        }
        className={"fill-brand-5"}
      />
      <path
        d={
          "M13 1h6v1h-6zM13 2h6v1h-6zM13 7h1v1h-1zM12 8h1v1h-1zM11 9h1v1h-1zM15 9h2v1h-2zM10 10h1v1h-1zM15 10h2v1h-2zM9 11h1v1h-1zM13 11h6v1h-6zM8 12h1v1h-1zM13 12h6v1h-6zM8 13h1v1h-1zM15 13h2v1h-2zM8 14h1v1h-1zM15 14h2v1h-2zM8 15h1v1h-1zM8 16h1v1h-1zM8 17h1v1h-1z"
        }
        className={"fill-brand-3"}
      />
    </g>
  ),
  compass: (
    <g shapeRendering={"crispEdges"}>
      <path
        d={
          "M13 2h6v1h-6zM11 3h4v1h-4zM17 3h4v1h-4zM10 4h12v1h-12zM9 5h11v1h-11zM21 5h2v1h-2zM9 6h9v1h-9zM20 6h3v1h-3zM8 7h8v1h-8zM20 7h4v1h-4zM8 8h6v1h-6zM19 8h5v1h-5zM8 9h1v1h-1zM10 9h4v1h-4zM19 9h3v1h-3zM23 9h1v1h-1zM8 10h1v1h-1zM10 10h3v1h-3zM18 10h4v1h-4zM23 10h1v1h-1zM8 11h5v1h-5zM18 11h6v1h-6zM8 12h4v1h-4zM16 12h8v1h-8zM9 13h3v1h-3zM14 13h9v1h-9zM9 14h2v1h-2zM12 14h11v1h-11zM10 15h12v1h-12zM11 16h4v1h-4zM17 16h4v1h-4zM13 17h6v1h-6z"
        }
        className={"fill-brand-9"}
      />
      <path
        d={
          "M27 2h1v1h-1zM3 3h1v1h-1zM15 3h2v1h-2zM14 8h1v1h-1zM9 9h1v1h-1zM14 9h1v1h-1zM22 9h1v1h-1zM9 10h1v1h-1zM13 10h2v1h-2zM22 10h1v1h-1zM13 11h5v1h-5zM12 12h4v1h-4zM12 13h2v1h-2zM29 13h1v1h-1zM2 14h1v1h-1zM11 14h1v1h-1zM15 16h2v1h-2z"
        }
        className={"fill-brand-7"}
      />
      <path
        d={
          "M15 0h2v1h-2zM12 1h8v1h-8zM10 2h3v1h-3zM19 2h3v1h-3zM9 3h2v1h-2zM21 3h2v1h-2zM8 4h2v1h-2zM22 4h2v1h-2zM8 5h1v1h-1zM23 5h1v1h-1zM7 6h2v1h-2zM23 6h2v1h-2zM7 7h1v1h-1zM24 7h1v1h-1zM7 8h1v1h-1zM24 8h1v1h-1zM6 9h2v1h-2zM15 9h2v1h-2zM24 9h2v1h-2zM6 10h2v1h-2zM15 10h2v1h-2zM24 10h2v1h-2zM7 11h1v1h-1zM24 11h1v1h-1zM7 12h1v1h-1zM24 12h1v1h-1zM7 13h2v1h-2zM23 13h2v1h-2zM8 14h1v1h-1zM23 14h1v1h-1zM8 15h2v1h-2zM22 15h2v1h-2zM9 16h2v1h-2zM21 16h2v1h-2zM10 17h3v1h-3zM19 17h3v1h-3zM12 18h8v1h-8zM15 19h2v1h-2z"
        }
        className={"fill-brand-5"}
      />
      <path
        d={
          "M20 5h1v1h-1zM18 6h2v1h-2zM16 7h4v1h-4zM15 8h4v1h-4zM17 9h2v1h-2zM17 10h1v1h-1z"
        }
        className={"fill-brand-3"}
      />
    </g>
  ),
  spin: (
    <g shapeRendering={"crispEdges"}>
      <path
        d={
          "M27 2h1v1h-1zM3 3h1v1h-1zM13 7h6v1h-6zM7 8h1v1h-1zM13 8h2v1h-2zM17 8h2v1h-2zM13 9h2v1h-2zM17 9h2v1h-2zM13 10h2v1h-2zM17 10h2v1h-2zM13 11h2v1h-2zM17 11h2v1h-2zM13 12h6v1h-6zM29 13h1v1h-1zM2 14h1v1h-1z"
        }
        className={"fill-brand-7"}
      />
      <path
        d={
          "M5 11h7v1h-7zM6 12h5v1h-5zM22 12h3v1h-3zM7 13h3v1h-3zM22 13h3v1h-3zM8 14h3v1h-3zM21 14h3v1h-3zM9 15h3v1h-3zM20 15h3v1h-3zM9 16h5v1h-5zM18 16h5v1h-5zM11 17h10v1h-10zM12 18h8v1h-8z"
        }
        className={"fill-brand-5"}
      />
      <path
        d={
          "M12 1h8v1h-8zM11 2h10v1h-10zM9 3h5v1h-5zM18 3h5v1h-5zM9 4h3v1h-3zM20 4h3v1h-3zM8 5h3v1h-3zM21 5h3v1h-3zM7 6h3v1h-3zM22 6h3v1h-3zM7 7h3v1h-3zM21 7h5v1h-5zM15 8h2v1h-2zM20 8h7v1h-7zM15 9h2v1h-2zM15 10h2v1h-2zM15 11h2v1h-2z"
        }
        className={"fill-brand-3"}
      />
    </g>
  ),
  mirror: (
    <g shapeRendering={"crispEdges"}>
      <path
        d={
          "M13 3h6v1h-6zM12 4h8v1h-8zM11 5h6v1h-6zM18 5h3v1h-3zM11 6h5v1h-5zM17 6h4v1h-4zM11 7h4v1h-4zM16 7h5v1h-5zM11 8h3v1h-3zM15 8h6v1h-6zM11 9h2v1h-2zM14 9h4v1h-4zM19 9h2v1h-2zM13 10h4v1h-4zM18 10h2v1h-2zM13 11h3v1h-3zM17 11h2v1h-2z"
        }
        className={"fill-brand-9"}
      />
      <path
        d={
          "M27 2h1v1h-1zM3 3h1v1h-1zM7 8h1v1h-1zM18 9h1v1h-1zM17 10h1v1h-1zM16 11h1v1h-1zM29 13h1v1h-1zM2 14h1v1h-1zM14 14h4v1h-4zM14 15h4v1h-4zM14 16h4v1h-4zM14 17h4v1h-4zM14 18h4v1h-4z"
        }
        className={"fill-brand-7"}
      />
      <path
        d={
          "M12 1h8v1h-8zM11 2h10v1h-10zM10 3h3v1h-3zM19 3h3v1h-3zM9 4h3v1h-3zM20 4h3v1h-3zM9 5h2v1h-2zM21 5h2v1h-2zM9 6h2v1h-2zM21 6h2v1h-2zM9 7h2v1h-2zM21 7h2v1h-2zM9 8h2v1h-2zM21 8h2v1h-2zM9 9h2v1h-2zM21 9h2v1h-2zM9 10h3v1h-3zM20 10h3v1h-3zM10 11h3v1h-3zM19 11h3v1h-3zM11 12h10v1h-10zM12 13h8v1h-8zM13 19h6v1h-6z"
        }
        className={"fill-brand-5"}
      />
      <path
        d={
          "M17 5h1v1h-1zM16 6h1v1h-1zM15 7h1v1h-1zM14 8h1v1h-1zM13 9h1v1h-1zM12 10h1v1h-1z"
        }
        className={"fill-brand-3"}
      />
    </g>
  ),
};

const DuelCardArt = ({
  card,
  className,
}: {
  card: DuelCard;
  className?: string;
}) => (
  <svg
    viewBox={"0 0 32 20"}
    fill={"none"}
    focusable={"false"}
    aria-hidden
    className={cn("block", className)}
  >
    {ART[card]}
  </svg>
);

/** A card as held in the hand: power, name, art, kind and effect. */
const DuelCardFace = ({
  card,
  large,
  className,
}: {
  card: DuelCard;
  large?: boolean;
  className?: string;
}) => {
  const { t } = useTranslation();
  const { kind, power } = DUEL_CARD_INFO[card];

  return (
    <span
      style={duelCardStyle(card)}
      className={cn(
        "relative flex flex-col rounded-xl border-2 border-solid p-1.5 text-center",
        large ? "h-[268px] w-[188px]" : "h-[188px] w-[128px]",
        classes.card,
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          "absolute -left-2.5 -top-2.5 z-[1] flex size-8 items-center justify-center rounded-full border-2 border-solid bg-paper-8 text-sm font-black text-foreground",
        )}
        style={{ borderColor: "var(--card)" }}
      >
        {power}
      </span>
      <span
        className={cn(
          "block truncate rounded-md bg-paper-4 px-1 py-0.5 font-black text-foreground",
          large ? "text-base" : "text-[13px]",
        )}
      >
        {t(`daily.duel.cards.${card}.name`)}
      </span>
      <span
        className={cn(
          "mt-1 flex items-center justify-center overflow-hidden rounded-md",
          large ? "h-[108px]" : "h-[68px]",
          classes.art,
        )}
      >
        <DuelCardArt card={card} className={"h-full w-full"} />
      </span>
      <span
        className={cn(
          "relative mx-auto -mt-2 block rounded-full border border-solid px-2 text-[9px] font-bold uppercase leading-4 tracking-wider text-foreground",
          classes.tag,
        )}
      >
        {t(`daily.duel.kinds.${kind}`)}
      </span>
      <span
        className={cn(
          "flex flex-1 items-center justify-center px-0.5 leading-tight text-foreground",
          large ? "text-sm" : "text-[11px]",
        )}
      >
        {t(`daily.duel.cards.${card}.effect`)}
      </span>
    </span>
  );
};

/** The same card lying flat, where a tall one would push the board away. */
const DuelCardChip = ({ card }: { card: DuelCard }) => {
  const { t } = useTranslation();

  return (
    <span
      style={duelCardStyle(card)}
      className={cn(
        "relative flex h-16 w-full items-center gap-2 rounded-lg border-2 border-solid p-1.5 text-left",
        classes.card,
      )}
    >
      <span
        aria-hidden
        className={
          "absolute -left-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full border-2 border-solid bg-paper-8 text-[10px] font-black text-foreground"
        }
        style={{ borderColor: "var(--card)" }}
      >
        {DUEL_CARD_INFO[card].power}
      </span>
      <span
        className={cn(
          "hidden h-full w-14 shrink-0 items-center rounded-md min-[400px]:flex",
          classes.art,
        )}
      >
        <DuelCardArt card={card} className={"w-full p-0.5"} />
      </span>
      <span className={"min-w-0"}>
        <span
          className={"block truncate text-[13px] font-black text-foreground"}
        >
          {t(`daily.duel.cards.${card}.name`)}
        </span>
        <span className={"line-clamp-2 text-[10px] leading-tight text-muted"}>
          {t(`daily.duel.cards.${card}.effect`)}
        </span>
      </span>
    </span>
  );
};

export { DuelCardFace, DuelCardArt, DuelCardChip };
