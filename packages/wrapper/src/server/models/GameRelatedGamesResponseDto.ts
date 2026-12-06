/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { Game } from './Game';
import type { GameRelatedFranchiseDto } from './GameRelatedFranchiseDto';
export type GameRelatedGamesResponseDto = {
    similarGames: Array<Game>;
    dlcs: Array<Game>;
    dlcOf: Array<Game>;
    expansions: Array<Game>;
    expansionOf: Array<Game>;
    expandedGames: Array<Game>;
    expandedGameOf: Array<Game>;
    remakes: Array<Game>;
    remakeOf: Array<Game>;
    remasters: Array<Game>;
    remasterOf: Array<Game>;
    franchise?: GameRelatedFranchiseDto | null;
    franchiseGames?: Array<Game>;
};

