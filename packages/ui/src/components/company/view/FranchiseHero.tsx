import { useTranslation } from "@repo/locales";
import { Menu } from "@mantine/core";
import {
  IconBrandTelegram,
  IconDots,
  IconLink,
  IconShare,
} from "@tabler/icons-react";
import { cn } from "#@/util";
import type { FranchiseDetailsResponseDto } from "@repo/wrapper/server";
import { MEDIA_CHIP_CLASS } from "./CompanyHeroActions";
import { useCompanyShare } from "./useCompanyShare";

export interface FranchiseHeroProps {
  franchise: FranchiseDetailsResponseDto;
  /** Covers of the franchise's best-known games, drawn as the hero mosaic. */
  covers: string[];
  canonicalPath: string;
  /**
   * Leave the mobile band free of actions. The mobile app renders them in its
   * floating header instead.
   * @default true
   */
  showMobileActions?: boolean;
}

const MOSAIC_MIN_COVERS = 6;

/**
 * Artwork of the franchise hero: a mosaic of the franchise's own covers, or
 * one of them as full-bleed artwork when there are too few to tile.
 */
function FranchiseArtwork({
  covers,
  variant,
}: {
  covers: string[];
  variant: "desktop" | "mobile";
}) {
  if (covers.length === 0) return null;

  const columns = variant === "mobile" ? 4 : 5;
  const tileWidth = variant === "mobile" ? 92 : 120;
  const tileHeight = variant === "mobile" ? 124 : 161;
  const left = variant === "mobile" ? -6 : 0;

  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none absolute overflow-clip",
        variant === "mobile"
          ? "inset-x-0 top-0 h-[268px] opacity-45"
          : "inset-y-0 right-0 hidden w-[640px] opacity-40 md:block",
      )}
    >
      {covers.length >= MOSAIC_MIN_COVERS ? (
        Array.from({ length: columns }).flatMap((_, column) =>
          [0, 1].map((row) => {
            const cover = covers[row * columns + column];
            if (!cover) return null;
            const top =
              variant === "mobile"
                ? row === 0
                  ? column % 2 === 0
                    ? -30
                    : -2
                  : 102 + (column % 2 === 0 ? 0 : 28)
                : row === 0
                  ? column % 2 === 0
                    ? -40
                    : 0
                  : 129 + (column % 2 === 0 ? 0 : 40);
            return (
              <div
                key={`${column}-${row}`}
                className={cn(
                  "absolute overflow-clip",
                  variant === "mobile" ? "rounded-[6px]" : "rounded-md",
                )}
                style={{
                  left: left + column * (tileWidth + 8),
                  top,
                  width: tileWidth,
                  height: tileHeight,
                }}
              >
                <img
                  src={cover}
                  alt=""
                  className="size-full object-cover"
                  loading="lazy"
                  decoding="async"
                />
              </div>
            );
          }),
        )
      ) : (
        <img
          src={covers[0]}
          alt=""
          className="size-full object-cover"
          loading="lazy"
          decoding="async"
        />
      )}
    </div>
  );
}

/**
 * Hero of the franchise page, built with the company page's language: mosaic of
 * the franchise's own covers, title, game count and the share menu. A franchise
 * has no logo or parent company, so those slots are omitted.
 */
export function FranchiseHero({
  franchise,
  covers,
  canonicalPath,
  showMobileActions = true,
}: FranchiseHeroProps) {
  const { t } = useTranslation();
  const { copyLink, share } = useCompanyShare(franchise.name, canonicalPath);

  const actions = (
    <div className="flex items-start gap-2">
      {/* Mobile band keeps the company hero's share chip; desktop has the menu. */}
      <button
        type="button"
        aria-label={t("company.share.share")}
        onClick={() => void share()}
        className={cn(MEDIA_CHIP_CLASS, "lg:hidden")}
        data-slot="franchise-hero-share"
      >
        <IconBrandTelegram size={20} aria-hidden />
      </button>
      <Menu position="bottom-end" width={260} shadow="lg">
        <Menu.Target>
          <button
            type="button"
            aria-label={t("company.hero.moreActions")}
            className={cn(
              "flex size-11 items-center justify-center rounded-lg border border-line bg-paper-8 text-foreground transition-colors hover:bg-panel-raised",
              "max-lg:size-10 max-lg:rounded-full max-lg:border-0",
              "max-lg:bg-[color-mix(in_srgb,var(--gn-media-scrim)_45%,transparent)]",
              "max-lg:text-[var(--gn-media-text)] max-lg:backdrop-blur-sm",
            )}
          >
            <IconDots size={20} aria-hidden />
          </button>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Item
            leftSection={<IconLink size={16} />}
            onClick={() => void copyLink()}
          >
            <span className="flex flex-col">
              <span>{t("company.share.copyLink")}</span>
              <span className="text-[12px] text-dimmed-1">{canonicalPath}</span>
            </span>
          </Menu.Item>
          <Menu.Item
            leftSection={<IconShare size={16} />}
            onClick={() => void share()}
          >
            {t("company.share.share")}
          </Menu.Item>
        </Menu.Dropdown>
      </Menu>
    </div>
  );

  return (
    <section
      className={cn(
        "relative isolate bg-paper-7",
        "max-lg:mx-[calc(50%-50vw)] max-lg:w-screen",
        "overflow-clip lg:rounded-2xl lg:bg-paper-0",
      )}
      data-slot="franchise-hero"
    >
      <div className="relative w-full overflow-clip lg:hidden">
        <FranchiseArtwork variant="mobile" covers={covers} />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-[268px] bg-gradient-to-b from-paper-7/50 via-paper-7/85 via-[55%] to-paper-7"
        />
        {showMobileActions && (
          <div className="absolute top-3 right-4">{actions}</div>
        )}
        {/* In flow so a long name grows the band instead of being clipped. */}
        <div className="relative flex min-h-[232px] flex-col justify-end px-4 pt-16 pb-4">
          <div className="flex min-w-0 flex-col gap-1">
            <p className="text-[12px] leading-[normal] font-medium text-dimmed-2">
              {t("franchise.hero.eyebrow")}
            </p>
            <h1 className="text-[26px] leading-8 font-bold break-words text-foreground">
              {franchise.name}
            </h1>
            <p className="text-[12px] leading-[normal] text-dimmed-2">
              {t("company.franchises.games", { count: franchise.gameCount })}
            </p>
          </div>
        </div>
      </div>

      <div className="relative hidden w-full lg:block lg:min-h-[240px]">
        <FranchiseArtwork variant="desktop" covers={covers} />

        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-paper-0 from-[42%] via-paper-0/40 via-[80%] to-paper-0/15"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-paper-0/0 from-[55%] to-paper-0/90"
        />

        <div className="relative flex flex-col gap-2.5 px-8 pt-10 pb-8 pr-24">
          <p className="text-[14px] leading-[normal] font-medium text-dimmed-2">
            {t("franchise.hero.eyebrow")}
          </p>
          <h1 className="text-[48px] leading-[56px] font-bold break-words text-foreground">
            {franchise.name}
          </h1>
          <p className="text-[12px] leading-[normal] text-dimmed-2">
            {t("company.franchises.games", { count: franchise.gameCount })}
          </p>
        </div>

        <div className="absolute top-10 right-8">{actions}</div>
      </div>
    </section>
  );
}
