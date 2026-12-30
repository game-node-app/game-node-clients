/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type WordSearchDuelEffectDto = {
    card: WordSearchDuelEffectDto.card;
    from: string;
    until: string;
    quadrant: number | null;
    reflected: boolean;
};
export namespace WordSearchDuelEffectDto {
    export enum card {
        FOG = 'fog',
        HINT = 'hint',
        FREEZE = 'freeze',
        BLANK = 'blank',
        SHIELD = 'shield',
        SHUFFLE = 'shuffle',
        ANTIDOTE = 'antidote',
        COMPASS = 'compass',
        SPIN = 'spin',
        MIRROR = 'mirror',
    }
}

