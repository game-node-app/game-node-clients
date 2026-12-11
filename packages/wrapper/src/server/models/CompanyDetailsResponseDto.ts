/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CompanyFranchiseDto } from './CompanyFranchiseDto';
import type { CompanyLogoDto } from './CompanyLogoDto';
import type { CompanySummaryDto } from './CompanySummaryDto';
export type CompanyDetailsResponseDto = {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    /**
     * IGDB ISO 3166-1 numeric country code, as stored.
     */
    country: number | null;
    startDate: string | null;
    /**
     * Precision of the founding date, as stored.
     */
    startDateCategory: string | null;
    url: string | null;
    logo: CompanyLogoDto | null;
    parent: CompanySummaryDto | null;
    subsidiaries: Array<CompanySummaryDto>;
    developedCount: number;
    publishedCount: number;
    franchises: Array<CompanyFranchiseDto>;
};

