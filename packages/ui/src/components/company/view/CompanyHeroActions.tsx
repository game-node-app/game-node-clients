import { useTranslation } from "@repo/locales";
import { Menu } from "@mantine/core";
import {
  IconBrandTelegram,
  IconDots,
  IconLink,
  IconShare,
} from "@tabler/icons-react";
import type { CompanyDetailsResponseDto } from "@repo/wrapper/server";
import { cn } from "#@/util";
import { useCompanyShare } from "./useCompanyShare";

export interface CompanyHeroActionsProps {
  company: CompanyDetailsResponseDto;
  /** Canonical page path (no query), shared and copied by the actions. */
  canonicalPath: string;
  /**
   * `desktop` is the design's labelled menu button next to the hero; `media` is
   * the pair of round chips drawn over the mobile artwork band.
   */
  variant?: "desktop" | "media";
}

/** Round media-scrim chip used by the mobile header and artwork band. */
export const MEDIA_CHIP_CLASS =
  "flex size-10 shrink-0 items-center justify-center rounded-full " +
  "bg-[color-mix(in_srgb,var(--gn-media-scrim)_45%,transparent)] " +
  "text-[var(--gn-media-text)] backdrop-blur-sm";

/**
 * Share actions of the company hero (design E-D1/E-D2 and E-M1/E-M4). The
 * default renders the desktop buttons and the menu; the mobile app replaces it
 * with the presenter that opens an action sheet.
 */
export function CompanyHeroActions({
  company,
  canonicalPath,
  variant = "desktop",
}: CompanyHeroActionsProps) {
  const { t } = useTranslation();
  const { copyLink, share } = useCompanyShare(company.name, canonicalPath);

  const menu = (
    <Menu position="bottom-end" width={260} shadow="lg">
      <Menu.Target>
        <button
          type="button"
          aria-label={t("company.hero.moreActions")}
          className={cn(
            variant === "desktop"
              ? "flex size-11 items-center justify-center rounded-lg border border-line bg-paper-8 text-foreground transition-colors hover:bg-panel-raised"
              : MEDIA_CHIP_CLASS,
          )}
          data-slot="company-hero-more"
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
          <span className="flex flex-col">
            <span>{t("company.share.share")}</span>
            <span className="text-[12px] text-dimmed-1">
              {t("company.share.shareHint")}
            </span>
          </span>
        </Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );

  if (variant === "media") {
    return (
      <div className="flex items-center gap-2" data-slot="company-hero-actions">
        <button
          type="button"
          aria-label={t("company.share.share")}
          onClick={() => void share()}
          className={MEDIA_CHIP_CLASS}
          data-slot="company-hero-share"
        >
          <IconBrandTelegram size={20} aria-hidden />
        </button>
        {menu}
      </div>
    );
  }

  return (
    <div className="flex items-start gap-2" data-slot="company-hero-actions">
      {menu}
    </div>
  );
}
