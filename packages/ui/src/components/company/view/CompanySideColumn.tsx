import { Link, cn } from "#@/util";
import { useTranslation } from "@repo/locales";
import { IconChevronRight, IconExternalLink } from "@tabler/icons-react";
import type {
  CompanyDetailsResponseDto,
  CompanyFranchiseDto,
  CompanySummaryDto,
} from "@repo/wrapper/server";
import { CompanyLogoTile } from "./CompanyLogoTile";
import { getCountryName } from "../util/countryNames";
import { getFoundationYear } from "../util/companyFormat";

export interface CompanySideColumnProps {
  company: CompanyDetailsResponseDto;
  className?: string;
}

function DetailRow({
  label,
  value,
  href,
}: {
  label: string;
  value: string;
  href?: string;
}) {
  return (
    <div
      className="flex items-center justify-between gap-3 border-b border-line pb-2.5 lg:flex-col lg:items-start lg:gap-1.5 lg:pb-3"
      data-slot="company-detail-row"
    >
      <span className="text-[14px] leading-[normal] text-dimmed-1 lg:text-[12px] lg:font-medium">
        {label}
      </span>
      {href ? (
        <Link
          href={href}
          className="flex min-w-0 items-center gap-1.5 text-right text-[14px] leading-[normal] font-medium text-brand lg:text-left"
        >
          <span className="truncate">{value}</span>
          <IconChevronRight size={14} aria-hidden className="shrink-0" />
        </Link>
      ) : (
        <span className="min-w-0 truncate text-right text-[14px] leading-[normal] font-medium text-foreground lg:text-left">
          {value}
        </span>
      )}
    </div>
  );
}

/**
 * "Detalhes" card: country, foundation year and the parent company, which is a
 * link to that company's own page.
 */
export function CompanyDetailsCard({
  company,
  className,
}: CompanySideColumnProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage || i18n.language || "en";
  const country = getCountryName(company.country, locale);
  const foundationYear = getFoundationYear(company.startDate);

  if (!country && !foundationYear && !company.parent) return null;

  return (
    <section
      className={cn(
        "flex w-full flex-col gap-3 overflow-clip rounded-2xl bg-paper-0 p-4 lg:p-6",
        className,
      )}
      data-slot="company-details"
    >
      <h2 className="text-[16px] leading-[normal] font-semibold text-foreground">
        {t("company.details.title")}
      </h2>
      {country && (
        <DetailRow label={t("company.details.country")} value={country} />
      )}
      {foundationYear && (
        <DetailRow
          label={t("company.details.founded")}
          value={foundationYear}
        />
      )}
      {company.parent && (
        <DetailRow
          label={t("company.details.parent")}
          value={company.parent.name}
          href={`/company/${company.parent.id}/${company.parent.slug}`}
        />
      )}
    </section>
  );
}

function FranchiseChip({ franchise }: { franchise: CompanyFranchiseDto }) {
  const { t } = useTranslation();

  return (
    <Link
      href={`/franchise/${franchise.id}/${franchise.slug}`}
      className={cn(
        "flex items-center gap-2 rounded-full border border-line bg-paper-8 py-2 pr-2.5 pl-3.5",
        "transition-colors hover:bg-panel-raised",
      )}
      data-slot="company-franchise-chip"
    >
      <span className="truncate text-[13px] leading-[normal] font-medium text-foreground">
        {franchise.name}
      </span>
      <span className="shrink-0 text-[12px] leading-[normal] text-dimmed-2">
        {t("company.franchises.games", { count: franchise.gameCount })}
      </span>
      <IconChevronRight
        size={14}
        aria-hidden
        className="shrink-0 text-dimmed-2"
      />
    </Link>
  );
}

/**
 * "Franquias" card: chips of the franchises with at least two of this
 * company's games, plus the caption that explains the rule.
 */
export function CompanyFranchisesCard({
  company,
  className,
}: CompanySideColumnProps) {
  const { t } = useTranslation();

  if (company.franchises.length === 0) return null;

  return (
    <section
      className={cn(
        "flex w-full flex-col gap-4 overflow-clip rounded-2xl bg-paper-0 p-4 lg:p-6",
        className,
      )}
      data-slot="company-franchises"
    >
      <div className="flex items-center gap-2">
        <h2 className="text-[16px] leading-[normal] font-semibold text-foreground">
          {t("company.franchises.title")}
        </h2>
        <span className="text-[13px] leading-[normal] font-medium text-dimmed-1">
          {company.franchises.length}
        </span>
      </div>
      <div className="flex flex-col items-start gap-2 lg:flex-row lg:flex-wrap">
        {company.franchises.map((franchise) => (
          <FranchiseChip key={franchise.id} franchise={franchise} />
        ))}
      </div>
      <p className="hidden text-[12px] leading-[normal] text-dimmed-3 lg:block">
        {t("company.franchises.hint")}
      </p>
    </section>
  );
}

function SubsidiaryRow({ company }: { company: CompanySummaryDto }) {
  return (
    <Link
      href={`/company/${company.id}/${company.slug}`}
      className={cn(
        "flex h-[60px] items-center gap-3 rounded-xl bg-paper-8 px-3 py-2.5",
        "transition-colors hover:bg-panel-raised",
      )}
      data-slot="company-subsidiary"
    >
      <CompanyLogoTile
        name={company.name}
        logoUrl={company.logo?.url}
        size="sm"
      />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-[14px] leading-[normal] font-medium text-foreground">
          {company.name}
        </span>
      </span>
      <IconChevronRight
        size={16}
        aria-hidden
        className="shrink-0 text-dimmed-2"
      />
    </Link>
  );
}

/** "Subsidiárias" card: the parent's other studios, one row each. */
export function CompanySubsidiariesCard({
  company,
  className,
}: CompanySideColumnProps) {
  const { t } = useTranslation();

  if (company.subsidiaries.length === 0) return null;

  return (
    <section
      className={cn(
        "flex w-full flex-col gap-3 overflow-clip rounded-2xl bg-paper-0 p-4 lg:p-6",
        className,
      )}
      data-slot="company-subsidiaries"
    >
      <div className="flex items-center gap-2">
        <h2 className="text-[16px] leading-[normal] font-semibold text-foreground">
          {t("company.subsidiaries.title")}
        </h2>
        <span className="text-[13px] leading-[normal] font-medium text-dimmed-1">
          {company.subsidiaries.length}
        </span>
      </div>
      <div className="flex flex-col gap-2">
        {company.subsidiaries.map((subsidiary) => (
          <SubsidiaryRow key={subsidiary.id} company={subsidiary} />
        ))}
      </div>
    </section>
  );
}

/**
 * "Sobre estes dados" card of the few-data state (design E-D4): explains the
 * gaps and links to the company's IGDB page so it can be completed there.
 */
export function CompanyDataNoteCard({
  company,
  className,
}: CompanySideColumnProps) {
  const { t } = useTranslation();

  return (
    <section
      className={cn(
        "flex w-full flex-col gap-4 overflow-clip rounded-2xl bg-paper-0 p-4 lg:p-6",
        className,
      )}
      data-slot="company-data-note"
    >
      <h2 className="text-[16px] leading-[normal] font-semibold text-foreground">
        {t("company.dataNote.title")}
      </h2>
      <p className="text-[13px] leading-[18px] text-dimmed-2">
        {t("company.dataNote.body")}
      </p>
      {company.url && (
        <a
          href={company.url}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(
            "flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-line bg-paper-8",
            "text-[14px] font-medium text-foreground transition-colors hover:bg-panel-raised",
          )}
        >
          {t("company.dataNote.contribute")}
          <IconExternalLink size={16} aria-hidden />
        </a>
      )}
    </section>
  );
}
