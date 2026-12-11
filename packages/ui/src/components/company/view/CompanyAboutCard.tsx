import { cn } from "#@/util";
import { useTranslation } from "@repo/locales";
import { useState } from "react";

export interface CompanyAboutCardProps {
  description: string;
  /** Company name, used by the mobile sheet's title ("About X"). */
  companyName?: string;
  className?: string;
}

/**
 * "Sobre" card: the IGDB description (English) clamped to four lines on mobile
 * and three on the web, with "Ler mais"/"Mostrar menos" and the original-text
 * caption (design E-D1 / E-M1). The mobile app replaces it with a sheet.
 */
export function CompanyAboutCard({
  description,
  className,
}: CompanyAboutCardProps) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);

  return (
    <section
      className={cn(
        "flex w-full flex-col gap-3 overflow-clip rounded-2xl bg-paper-0 p-4 lg:gap-4 lg:p-6",
        className,
      )}
      data-slot="company-about"
    >
      <h2 className="text-[16px] leading-[normal] font-semibold text-foreground">
        {t("company.about.title")}
      </h2>
      <p
        className={cn(
          "text-[14px] leading-[22px] whitespace-pre-line text-dimmed-2 lg:text-[15px] lg:leading-6",
          !expanded && "line-clamp-4 lg:line-clamp-3",
        )}
        data-slot="company-about-text"
      >
        {description}
      </p>
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => setExpanded((current) => !current)}
          className="text-[13px] font-medium text-brand"
          data-slot="company-about-toggle"
        >
          {expanded ? t("company.about.readLess") : t("company.about.readMore")}
        </button>
        <span className="text-right text-[12px] text-dimmed-3">
          {t("company.about.igdbNote")}
        </span>
      </div>
    </section>
  );
}
