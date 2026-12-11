import { Link, cn } from "#@/util";
import { useTranslation } from "@repo/locales";
import { buildPresenterComponent } from "#@/context";
import { IconBuilding, IconChevronRight } from "@tabler/icons-react";
import type { CompanyDetailsResponseDto } from "@repo/wrapper/server";
import { CompanyLogoTile } from "./CompanyLogoTile";
import { CompanyHeroActions } from "./CompanyHeroActions";
import { getCountryName } from "../util/countryNames";
import { getFoundationYear } from "../util/companyFormat";

export interface CompanyHeroProps {
  company: CompanyDetailsResponseDto;
  /** Covers of the company's best-known games, drawn as the hero mosaic. */
  covers: string[];
  /** Canonical page path (no query) used by the share actions. */
  canonicalPath: string;
  /**
   * Leave the mobile band free of actions. The mobile app renders them in its
   * floating header instead (`AppPage` endButtons).
   * @default true
   */
  showMobileActions?: boolean;
}

const DESKTOP_MOSAIC_COLUMNS = 5;
const MOBILE_MOSAIC_COLUMNS = 4;

/** Below this many covers a single artwork reads better than a sparse grid. */
const MOSAIC_MIN_COVERS = 6;

const CompanyHeroActionsPresenter = buildPresenterComponent(
  "CompanyHeroActions",
  CompanyHeroActions,
);

/**
 * Artwork of the hero: the mosaic of the company's best-known covers, or one
 * of those covers when there are too few to tile the area.
 */
function HeroArtwork({
  covers,
  variant,
}: {
  covers: string[];
  variant: "desktop" | "mobile";
}) {
  if (covers.length === 0) return null;

  if (covers.length < MOSAIC_MIN_COVERS) {
    return (
      <div
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-0 overflow-clip",
          variant === "desktop" ? "opacity-40" : "opacity-35",
        )}
        data-slot={
          variant === "desktop"
            ? "company-hero-artwork"
            : "company-hero-artwork-mobile"
        }
      >
        <img
          src={covers[0]}
          alt=""
          className="size-full object-cover"
          loading="lazy"
          decoding="async"
        />
      </div>
    );
  }

  const columns =
    variant === "desktop" ? DESKTOP_MOSAIC_COLUMNS : MOBILE_MOSAIC_COLUMNS;
  const tileWidth = variant === "desktop" ? 120 : 92;
  const tileHeight = variant === "desktop" ? 161 : 124;
  const gap = 8;
  const left = variant === "desktop" ? 0 : -6;

  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none absolute overflow-clip",
        variant === "desktop"
          ? "inset-y-0 right-0 hidden w-[640px] opacity-40 lg:block"
          : "top-0 left-0 h-[268px] w-screen opacity-30",
      )}
      data-slot={
        variant === "desktop"
          ? "company-hero-mosaic"
          : "company-hero-mosaic-mobile"
      }
    >
      {Array.from({ length: columns }).flatMap((_, column) =>
        [0, 1].map((row) => {
          const cover = covers[row * columns + column];
          if (!cover) return null;
          const top =
            variant === "desktop"
              ? row === 0
                ? column % 2 === 0
                  ? -40
                  : 0
                : 129 + (column % 2 === 0 ? 0 : 40)
              : row === 0
                ? column % 2 === 0
                  ? -30
                  : -2
                : 102 + (column % 2 === 0 ? 0 : 28);
          return (
            <div
              key={`mosaic-${column}-${row}`}
              className={cn(
                "absolute overflow-clip",
                variant === "desktop" ? "rounded-md" : "rounded-[6px]",
              )}
              style={{
                left: left + column * (tileWidth + gap),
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
      )}
    </div>
  );
}

/** Mobile gradient: the band fades into the canvas at 55% (design E-M1). */
function MobileScrim() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 top-0 h-[268px] bg-gradient-to-b from-paper-7/50 via-paper-7/85 via-[55%] to-paper-7"
    />
  );
}

/** Desktop scrims of the 300 px panel, under the text and logo. */
function DesktopScrims() {
  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-paper-0 from-[42%] via-paper-0/40 via-[80%] to-paper-0/15"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-paper-0/0 from-[55%] to-paper-0/90"
      />
    </>
  );
}

/**
 * Hero of the company page. Desktop (design E-D1): 300 px panel with the logo
 * at 32/40, the identification block at 224 px and the actions on the right.
 * Mobile (design E-M1): 232 px full-bleed band with the logo at 16/124, the
 * identification block at 120/128 and the counts in a card right below it.
 */
export function CompanyHero({
  company,
  covers,
  canonicalPath,
  showMobileActions = true,
}: CompanyHeroProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage || i18n.language || "en";
  const country = getCountryName(company.country, locale);
  const foundationYear = getFoundationYear(company.startDate);

  const eyebrow = [
    t("company.hero.eyebrow"),
    country,
    foundationYear
      ? t("company.hero.founded", { year: foundationYear })
      : undefined,
  ]
    .filter((part): part is string => !!part)
    .join("  ·  ");

  const stats = [
    company.developedCount > 0
      ? {
          value: company.developedCount,
          label: t("company.hero.developedCount", {
            count: company.developedCount,
          }),
          shortLabel: t("company.hero.developedShort"),
        }
      : undefined,
    company.publishedCount > 0
      ? {
          value: company.publishedCount,
          label: t("company.hero.publishedCount", {
            count: company.publishedCount,
          }),
          shortLabel: t("company.hero.publishedShort"),
        }
      : undefined,
    company.franchises.length > 0
      ? {
          value: company.franchises.length,
          label: t("company.hero.franchisesCount", {
            count: company.franchises.length,
          }),
          shortLabel: t("company.hero.franchisesShort"),
        }
      : undefined,
  ].filter(
    (stat): stat is { value: number; label: string; shortLabel: string } =>
      !!stat,
  );

  const parentPill = company.parent && (
    <Link
      href={`/company/${company.parent.id}/${company.parent.slug}`}
      className={cn(
        "inline-flex w-fit max-w-full items-center rounded-full border border-line bg-paper-8",
        "whitespace-nowrap",
        // Compact pill of the mobile design: icon + name only.
        "gap-1.5 py-[5px] pr-2.5 pl-2 text-[12px]",
        "lg:gap-2 lg:py-1.5 lg:pr-3 lg:pl-2.5 lg:text-[13px]",
      )}
      data-slot="company-hero-parent"
    >
      <IconBuilding
        size={12}
        aria-hidden
        className="shrink-0 text-dimmed-2 lg:hidden"
      />
      <IconBuilding
        size={14}
        aria-hidden
        className="hidden shrink-0 text-dimmed-2 lg:block"
      />
      <span className="hidden font-normal text-dimmed-2 lg:inline">
        {t("company.hero.subsidiaryOf")}
      </span>
      <span className="truncate font-medium text-foreground">
        {company.parent.name}
      </span>
      <IconChevronRight
        size={12}
        aria-hidden
        className="shrink-0 text-dimmed-2 lg:hidden"
      />
      <IconChevronRight
        size={14}
        aria-hidden
        className="hidden shrink-0 text-dimmed-2 lg:block"
      />
    </Link>
  );

  const statsCard = stats.length > 0 && (
    <div
      className="flex items-start justify-between gap-4 rounded-2xl bg-paper-0 px-4 py-3.5"
      data-slot="company-hero-stats"
    >
      {stats.map((stat) => (
        <div key={stat.label} className="flex min-w-0 flex-col gap-0.5">
          <span className="text-[24px] leading-[normal] font-bold text-foreground">
            {stat.value}
          </span>
          <span className="text-[12px] leading-[normal] text-dimmed-2">
            {stat.shortLabel}
          </span>
        </div>
      ))}
    </div>
  );

  return (
    <section
      className={cn(
        "relative isolate bg-paper-7",
        // Full-bleed band whatever the shell's horizontal padding is (web
        // page 32px, Ionic content 16px).
        "max-lg:mx-[calc(50%-50vw)] max-lg:w-screen",
        "lg:overflow-clip lg:rounded-2xl lg:bg-paper-0",
      )}
      data-slot="company-hero"
    >
      {/* Mobile: artwork band with logo and identification over it. */}
      <div className="relative w-full overflow-clip lg:hidden">
        <HeroArtwork variant="mobile" covers={covers} />
        <MobileScrim />
        {showMobileActions && (
          <div className="absolute top-3 right-4">
            <CompanyHeroActionsPresenter
              company={company}
              canonicalPath={canonicalPath}
              variant="media"
            />
          </div>
        )}
        <div className="absolute top-[124px] left-4">
          <CompanyLogoTile
            name={company.name}
            logoUrl={company.logo?.url}
            className="size-[88px] rounded-xl p-3"
          />
        </div>
        {/* In flow so a two-line name grows the band instead of clipping the
            parent pill (the design's 232 px fit only a single-line title). */}
        <div className="relative min-h-[232px] pt-[128px] pr-4 pb-4 pl-[120px]">
          <div className="flex min-w-0 flex-col gap-1.5">
            <p className="truncate text-[12px] leading-[normal] font-medium text-dimmed-2">
              {eyebrow}
            </p>
            <h1 className="text-[26px] leading-8 font-bold break-words text-foreground">
              {company.name}
            </h1>
            {parentPill}
          </div>
        </div>
      </div>

      {statsCard && <div className="px-4 pt-4 lg:hidden">{statsCard}</div>}

      {/* Desktop: 300 px panel with the artwork confined to its right. */}
      <div className="relative hidden w-full lg:block lg:min-h-[300px]">
        <HeroArtwork variant="desktop" covers={covers} />
        <DesktopScrims />

        <CompanyLogoTile
          name={company.name}
          logoUrl={company.logo?.url}
          className="absolute top-10 left-8 size-[160px] rounded-2xl p-5"
        />

        <div className="relative flex flex-col pt-10 pr-8 pb-8 pl-[224px]">
          <div className="flex w-full max-w-[560px] min-w-0 flex-col gap-2.5">
            <p className="text-[14px] leading-[normal] font-medium whitespace-pre text-dimmed-2">
              {eyebrow}
            </p>
            <h1 className="text-[48px] leading-[56px] font-bold break-words text-foreground">
              {company.name}
            </h1>
            {parentPill}
            {stats.length > 0 && (
              <div className="flex gap-8 pt-2.5">
                {stats.map((stat) => (
                  <div
                    key={stat.label}
                    className="flex min-w-0 flex-col gap-0.5"
                  >
                    <span className="text-[24px] leading-[normal] font-bold text-foreground">
                      {stat.value}
                    </span>
                    <span className="text-[12px] leading-[normal] text-dimmed-2">
                      {stat.label}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="absolute top-10 right-8">
          <CompanyHeroActionsPresenter
            company={company}
            canonicalPath={canonicalPath}
            variant="desktop"
          />
        </div>
      </div>
    </section>
  );
}
