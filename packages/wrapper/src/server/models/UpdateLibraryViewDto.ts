/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type UpdateLibraryViewDto = {
    name?: string;
    /**
     * The library page's URL query, stored verbatim and never interpreted.
     */
    query?: string;
    showInSidebar?: boolean;
    /**
     * When true, clears the flag on the previously default view in the same transaction.
     */
    isDefault?: boolean;
};

