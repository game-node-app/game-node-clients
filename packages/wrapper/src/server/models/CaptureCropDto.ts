/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type CaptureCropDto = {
    'x': number;
    'y': number;
    width: number;
    height: number;
    zoom: number;
    aspect: CaptureCropDto.aspect;
};
export namespace CaptureCropDto {
    export enum aspect {
        _16_9 = '16:9',
        _21_9 = '21:9',
        ORIGINAL = 'original',
    }
}

