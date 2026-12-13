import type { TFunction } from "i18next";
import type { OnboardingCover } from "../types";

/** Native size of the share card; the canvas draws it at 1:1. */
export const SHARE_CARD_WIDTH = 1080;
export const SHARE_CARD_HEIGHT = 1350;

/** Covers the card fits at its native size. */
export const SHARE_CARD_MAX_COVERS = 3;

export interface ShareCardStat {
  label: string;
  value: string;
}

export interface ShareCardCover {
  url: string;
  name: string;
}

/**
 * Everything the canvas draws, already formatted: the card never reads a hook
 * or a translation, so web, mobile and the PNG share one renderer.
 */
export interface ShareCardModel {
  username: string;
  tagline: string;
  levelLabel: string | null;
  /** Public address without the protocol, only when the shelf is shareable. */
  address: string | null;
  /** Canonical absolute URL the card belongs to, for the share sheet. */
  url: string;
  stats: ShareCardStat[];
  covers: ShareCardCover[];
  milestoneLabel: string | null;
  xpLabel: string | null;
  footer: string;
}

export interface ShareSummaryValues {
  games?: number | null;
  hours?: number | null;
  achievements?: number | null;
}

type Translate = (key: string, options?: Record<string, unknown>) => string;

/**
 * One localized fragment per real stat: "184 games", "1,420 h", "12
 * achievements". Empty when nothing is known, so the shared text never invents
 * a number.
 */
export function buildShareSummary(
  values: ShareSummaryValues,
  t: TFunction,
  language: string,
): string {
  const translate = t as unknown as Translate;
  const fragments: string[] = [];

  if (values.games != null) {
    fragments.push(
      translate("onboarding.common.games", { count: values.games }),
    );
  }

  if (values.hours != null) {
    fragments.push(
      translate("onboarding.common.hours", {
        hours: new Intl.NumberFormat(language || undefined, {
          maximumFractionDigits: 0,
        }).format(values.hours),
      }),
    );
  }

  if (values.achievements != null) {
    fragments.push(
      translate("onboarding.common.achievements", {
        count: values.achievements,
      }),
    );
  }

  return fragments.join(" · ");
}

/** Covers of the card: the first few real ones, in shelf order. */
export function toShareCardCovers(covers: OnboardingCover[]): ShareCardCover[] {
  return covers.slice(0, SHARE_CARD_MAX_COVERS).map((cover) => ({
    url: cover.url,
    name: cover.name,
  }));
}
