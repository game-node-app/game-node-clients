import type { CatalogGameDto } from "@repo/wrapper/server";
import type { TGameOrSearchGame } from "#@/components/game/util/types";
import {
  getSafeSizedImageUrl,
  ImageSize,
} from "#@/components/game/util/getSizedImageUrl";

/**
 * Company logo at the size the 160 px tile needs. IGDB stores the small
 * `t_thumb` preset of a JPEG, which crops a wide wordmark and paints its
 * transparent background black; the medium preset as PNG keeps the artwork on
 * the light tile of the design.
 */
export function getCompanyLogoUrl(logoUrl: string | null | undefined) {
  if (!logoUrl) return undefined;
  const withProtocol = logoUrl.startsWith("//") ? `https:${logoUrl}` : logoUrl;
  return withProtocol
    .replace(
      /\/igdb\/image\/upload\/(t_\w+)\//,
      "/igdb/image/upload/t_logo_med/",
    )
    .replace(/\.jpe?g($|\?)/i, ".png$1");
}

/**
 * The catalog games carry only the fields the default game figure reads (id,
 * name, cover and source), so they are handed to `GameGridItem` through this
 * adapter instead of a company-specific card.
 */
export function toGameFigureGame(game: CatalogGameDto): TGameOrSearchGame {
  return {
    id: game.id,
    name: game.name,
    cover: game.cover,
    source: game.source,
  } as unknown as TGameOrSearchGame;
}

/** IGDB cover of a catalog game at the size the company page draws. */
export function getCompanyGameCoverUrl(
  coverUrl: string | null | undefined,
  size: ImageSize = ImageSize.COVER_BIG,
) {
  return coverUrl ? getSafeSizedImageUrl(coverUrl, size) : undefined;
}

/**
 * Year of a company's founding date. The API stores a full date with a
 * `startDateCategory` (precision) field; the page always shows the year, which
 * is what the design's "Fundada em 1999" / "Fundação 1999" ask for.
 */
export function getFoundationYear(
  startDate: string | null | undefined,
): string | undefined {
  if (!startDate) return undefined;
  const date = new Date(startDate);
  if (Number.isNaN(date.getTime())) return undefined;
  return String(date.getUTCFullYear());
}

/**
 * Monogram of a company without a logo: the initials of up to two words
 * ("Starry Studio" → "SS"), as the design's fallback tile shows.
 */
export function getCompanyMonogram(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
}
