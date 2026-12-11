import { cn } from "#@/util";
import { getCompanyLogoUrl, getCompanyMonogram } from "../util/companyFormat";

export interface CompanyLogoTileProps {
  name: string;
  /** IGDB logo URL (protocol-relative); a monogram tile is drawn without it. */
  logoUrl?: string | null;
  size?: "lg" | "md" | "sm";
  className?: string;
}

const TILE_CLASSES: Record<
  NonNullable<CompanyLogoTileProps["size"]>,
  { tile: string; text: string; padding: string }
> = {
  lg: { tile: "size-[160px] rounded-2xl", text: "text-[48px]", padding: "p-5" },
  md: { tile: "size-[88px] rounded-2xl", text: "text-[28px]", padding: "p-3" },
  sm: { tile: "size-[40px] rounded-lg", text: "text-[14px]", padding: "p-1.5" },
};

/**
 * Company logo tile. IGDB logos are dark artwork on a transparent background,
 * so they sit on a fixed light square; a company without a logo shows the
 * initials of its name on the raised surface instead (design E-D4 / E-M6).
 */
export function CompanyLogoTile({
  name,
  logoUrl,
  size = "lg",
  className,
}: CompanyLogoTileProps) {
  const styles = TILE_CLASSES[size];
  const hasLogo = !!logoUrl;

  return (
    <div
      // theme-exempt: the IGDB logo tile is fixed light artwork in every theme.
      className={cn(
        "flex shrink-0 items-center justify-center overflow-clip",
        styles.tile,
        styles.padding,
        hasLogo ? "bg-[#F2F2F2]" : "bg-paper-8",
        className,
      )}
      data-slot="company-logo-tile"
      data-variant={hasLogo ? "logo" : "monogram"}
    >
      {hasLogo ? (
        <img
          src={getCompanyLogoUrl(logoUrl)}
          alt={name}
          className="size-full object-contain"
          loading="lazy"
          decoding="async"
        />
      ) : (
        <span
          aria-hidden
          className={cn("font-bold text-dimmed-2", styles.text)}
        >
          {getCompanyMonogram(name)}
        </span>
      )}
    </div>
  );
}
