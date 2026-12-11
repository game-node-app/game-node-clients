import { cn } from "#@/util";
import { useTranslation } from "@repo/locales";
import type { CompanyDetailsResponseDto } from "@repo/wrapper/server";
import type { CompanyGameRole } from "../hooks/useCompanyGames";

export interface CompanyRoleFilterProps {
  company: CompanyDetailsResponseDto;
  role: CompanyGameRole;
  onRoleChange: (role: CompanyGameRole) => void;
  /** Total of the "Todos" tab; defaults to the company's role counts. */
  allTotal?: number;
  className?: string;
}

/**
 * Role filter of the company games (design E-D1 / E-M1): a segmented control
 * on the inset surface, full width on mobile and content width on the web.
 * Hidden when only one role has games, since the split would be meaningless.
 */
export function CompanyRoleFilter({
  company,
  role,
  onRoleChange,
  allTotal,
  className,
}: CompanyRoleFilterProps) {
  const { t } = useTranslation();

  if (company.developedCount === 0 || company.publishedCount === 0) {
    return null;
  }

  const tabs: { value: CompanyGameRole; label: string; count: number }[] = [
    {
      value: "any",
      label: t("company.games.tabs.all"),
      count: allTotal ?? company.developedCount + company.publishedCount,
    },
    {
      value: "developer",
      label: t("company.games.tabs.developed"),
      count: company.developedCount,
    },
    {
      value: "publisher",
      label: t("company.games.tabs.published"),
      count: company.publishedCount,
    },
  ];

  return (
    <div
      role="tablist"
      aria-label={t("company.games.filterLabel")}
      className={cn(
        "flex w-full gap-0.5 rounded-[10px] border border-line bg-paper-0 p-1",
        "lg:w-fit lg:gap-0.5",
        className,
      )}
      data-slot="company-games-role-filter"
    >
      {tabs.map((tab) => {
        const active = tab.value === role;
        return (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onRoleChange(tab.value)}
            className={cn(
              "flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-[13px] font-medium",
              "lg:flex-none",
              active
                ? "bg-panel-raised text-foreground"
                : "text-dimmed-2 hover:text-foreground",
            )}
            data-slot="company-games-role-tab"
          >
            <span className="truncate">{tab.label}</span>
            <span
              className={cn(
                "shrink-0 text-[12px]",
                active ? "text-brand" : "text-dimmed-1",
              )}
            >
              {tab.count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
