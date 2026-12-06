/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { BulkCollectionsActionDto } from './BulkCollectionsActionDto';
import type { BulkFavoriteActionDto } from './BulkFavoriteActionDto';
import type { BulkRemoveActionDto } from './BulkRemoveActionDto';
import type { BulkStatusActionDto } from './BulkStatusActionDto';
import type { BulkVisibilityActionDto } from './BulkVisibilityActionDto';
import type { FindCollectionEntriesDto } from './FindCollectionEntriesDto';
export type BulkCollectionEntriesDto = {
    /**
     * Entries to change. Send with either entryIds or filters.
     */
    entryIds?: Array<string>;
    /**
     * Listing filters selecting the owner's entries. Send with either entryIds or filters.
     */
    filters?: FindCollectionEntriesDto;
    action: (BulkStatusActionDto | BulkCollectionsActionDto | BulkFavoriteActionDto | BulkVisibilityActionDto | BulkRemoveActionDto);
};

