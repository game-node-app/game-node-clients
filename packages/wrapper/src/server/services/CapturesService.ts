/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { AddCaptureAlbumItemsDto } from '../models/AddCaptureAlbumItemsDto';
import type { ApplyPaletteAccentDto } from '../models/ApplyPaletteAccentDto';
import type { BulkCaptureActionDto } from '../models/BulkCaptureActionDto';
import type { BulkCaptureActionResponseDto } from '../models/BulkCaptureActionResponseDto';
import type { CaptureAlbumDetailDto } from '../models/CaptureAlbumDetailDto';
import type { CaptureAlbumSummaryDto } from '../models/CaptureAlbumSummaryDto';
import type { CaptureCommentRemovedResponseDto } from '../models/CaptureCommentRemovedResponseDto';
import type { CaptureCommentResponseDto } from '../models/CaptureCommentResponseDto';
import type { CaptureLikeResponseDto } from '../models/CaptureLikeResponseDto';
import type { CaptureProcessingStatusResponseDto } from '../models/CaptureProcessingStatusResponseDto';
import type { CaptureQuotaResponseDto } from '../models/CaptureQuotaResponseDto';
import type { CaptureReportReceiptResponseDto } from '../models/CaptureReportReceiptResponseDto';
import type { CaptureResponseDto } from '../models/CaptureResponseDto';
import type { CaptureSaveResponseDto } from '../models/CaptureSaveResponseDto';
import type { CaptureShowcaseResponseDto } from '../models/CaptureShowcaseResponseDto';
import type { CaptureSpoilerFlagResponseDto } from '../models/CaptureSpoilerFlagResponseDto';
import type { CaptureUploadAcceptedDto } from '../models/CaptureUploadAcceptedDto';
import type { CreateCaptureAlbumDto } from '../models/CreateCaptureAlbumDto';
import type { CreateCaptureCommentDto } from '../models/CreateCaptureCommentDto';
import type { DetectCaptureContextRequestDto } from '../models/DetectCaptureContextRequestDto';
import type { DetectCaptureContextResponseDto } from '../models/DetectCaptureContextResponseDto';
import type { GameCapturesSummaryResponseDto } from '../models/GameCapturesSummaryResponseDto';
import type { PaginatedCaptureCommentsResponseDto } from '../models/PaginatedCaptureCommentsResponseDto';
import type { PaginatedCaptureFeedResponseDto } from '../models/PaginatedCaptureFeedResponseDto';
import type { PaginatedCapturesResponseDto } from '../models/PaginatedCapturesResponseDto';
import type { PaginatedSavedCapturesResponseDto } from '../models/PaginatedSavedCapturesResponseDto';
import type { ReportCaptureDto } from '../models/ReportCaptureDto';
import type { SteamImportPreviewResponseDto } from '../models/SteamImportPreviewResponseDto';
import type { UpdateCaptureAlbumDto } from '../models/UpdateCaptureAlbumDto';
import type { UpdateCaptureDto } from '../models/UpdateCaptureDto';
import type { UpdateShowcaseDto } from '../models/UpdateShowcaseDto';
import type { UploadCaptureBodyDto } from '../models/UploadCaptureBodyDto';
import type { UserCapturesSummaryResponseDto } from '../models/UserCapturesSummaryResponseDto';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class CapturesService {
    /**
     * @param userId
     * @returns CaptureShowcaseResponseDto
     * @throws ApiError
     */
    public static capturesShowcaseControllerGetShowcaseV1(
        userId: string,
    ): CancelablePromise<CaptureShowcaseResponseDto> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/captures/showcase/user/{userId}',
            path: {
                'userId': userId,
            },
        });
    }
    /**
     * @param requestBody
     * @returns CaptureShowcaseResponseDto
     * @throws ApiError
     */
    public static capturesShowcaseControllerUpdateShowcaseV1(
        requestBody: UpdateShowcaseDto,
    ): CancelablePromise<CaptureShowcaseResponseDto> {
        return __request(OpenAPI, {
            method: 'PUT',
            url: '/v1/captures/showcase',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param captureId
     * @returns CaptureShowcaseResponseDto
     * @throws ApiError
     */
    public static capturesShowcaseControllerSetCoverCaptureV1(
        captureId: string,
    ): CancelablePromise<CaptureShowcaseResponseDto> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/captures/showcase/cover/{captureId}',
            path: {
                'captureId': captureId,
            },
        });
    }
    /**
     * @param requestBody
     * @returns ApplyPaletteAccentDto
     * @returns any
     * @throws ApiError
     */
    public static capturesShowcaseControllerApplyPaletteAccentV1(
        requestBody: ApplyPaletteAccentDto,
    ): CancelablePromise<ApplyPaletteAccentDto | any> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/captures/showcase/accent',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param userId
     * @returns CaptureAlbumSummaryDto
     * @throws ApiError
     */
    public static capturesAlbumsControllerListUserAlbumsV1(
        userId: string,
    ): CancelablePromise<Array<CaptureAlbumSummaryDto>> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/captures/albums/user/{userId}',
            path: {
                'userId': userId,
            },
        });
    }
    /**
     * @param requestBody
     * @returns CaptureAlbumDetailDto
     * @throws ApiError
     */
    public static capturesAlbumsControllerCreateAlbumV1(
        requestBody: CreateCaptureAlbumDto,
    ): CancelablePromise<CaptureAlbumDetailDto> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/captures/albums',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param albumId
     * @returns CaptureAlbumDetailDto
     * @throws ApiError
     */
    public static capturesAlbumsControllerGetAlbumDetailV1(
        albumId: string,
    ): CancelablePromise<CaptureAlbumDetailDto> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/captures/albums/{albumId}',
            path: {
                'albumId': albumId,
            },
        });
    }
    /**
     * @param albumId
     * @param requestBody
     * @returns CaptureAlbumDetailDto
     * @throws ApiError
     */
    public static capturesAlbumsControllerUpdateAlbumV1(
        albumId: string,
        requestBody: UpdateCaptureAlbumDto,
    ): CancelablePromise<CaptureAlbumDetailDto> {
        return __request(OpenAPI, {
            method: 'PATCH',
            url: '/v1/captures/albums/{albumId}',
            path: {
                'albumId': albumId,
            },
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param albumId
     * @returns void
     * @throws ApiError
     */
    public static capturesAlbumsControllerDeleteAlbumV1(
        albumId: string,
    ): CancelablePromise<void> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/v1/captures/albums/{albumId}',
            path: {
                'albumId': albumId,
            },
        });
    }
    /**
     * @param albumId
     * @param requestBody
     * @returns CaptureAlbumDetailDto
     * @throws ApiError
     */
    public static capturesAlbumsControllerAddAlbumItemsV1(
        albumId: string,
        requestBody: AddCaptureAlbumItemsDto,
    ): CancelablePromise<CaptureAlbumDetailDto> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/captures/albums/{albumId}/items',
            path: {
                'albumId': albumId,
            },
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param albumId
     * @param itemId
     * @returns CaptureAlbumDetailDto
     * @throws ApiError
     */
    public static capturesAlbumsControllerRemoveAlbumItemV1(
        albumId: string,
        itemId: string,
    ): CancelablePromise<CaptureAlbumDetailDto> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/v1/captures/albums/{albumId}/items/{itemId}',
            path: {
                'albumId': albumId,
                'itemId': itemId,
            },
        });
    }
    /**
     * @param formData
     * @returns CaptureUploadAcceptedDto
     * @throws ApiError
     */
    public static capturesControllerUploadV1(
        formData: UploadCaptureBodyDto,
    ): CancelablePromise<CaptureUploadAcceptedDto> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/captures/upload',
            formData: formData,
            mediaType: 'multipart/form-data',
            errors: {
                429: `The daily upload limit or the processing backlog limit was reached.`,
            },
        });
    }
    /**
     * @param requestBody
     * @returns DetectCaptureContextResponseDto
     * @throws ApiError
     */
    public static capturesControllerDetectContextV1(
        requestBody: DetectCaptureContextRequestDto,
    ): CancelablePromise<DetectCaptureContextResponseDto> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/captures/detect-context',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @returns CaptureQuotaResponseDto
     * @throws ApiError
     */
    public static capturesControllerGetQuotaV1(): CancelablePromise<CaptureQuotaResponseDto> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/captures/quota',
        });
    }
    /**
     * @returns CaptureProcessingStatusResponseDto
     * @throws ApiError
     */
    public static capturesControllerGetProcessingStatusV1(): CancelablePromise<CaptureProcessingStatusResponseDto> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/captures/processing',
        });
    }
    /**
     * @param page Steam Web API page of public screenshots
     * @returns SteamImportPreviewResponseDto
     * @throws ApiError
     */
    public static capturesControllerGetSteamImportPreviewV1(
        page: number = 1,
    ): CancelablePromise<SteamImportPreviewResponseDto> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/captures/import/steam',
            query: {
                'page': page,
            },
        });
    }
    /**
     * @param criteria `following` limits the feed to followed profiles
     * @param cursor Opaque keyset cursor returned by the previous page's `nextCursor`
     * @param offset To page by offset, send 0 on the first page. Without it, a page can hold fewer than `limit` groups: continue with `cursor`
     * @param limit
     * @returns PaginatedCaptureFeedResponseDto
     * @throws ApiError
     */
    public static capturesControllerGetFeedV1(
        criteria: 'following' | 'all' = 'all',
        cursor?: string,
        offset?: number,
        limit: number = 10,
    ): CancelablePromise<PaginatedCaptureFeedResponseDto> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/captures/feed',
            query: {
                'criteria': criteria,
                'cursor': cursor,
                'offset': offset,
                'limit': limit,
            },
        });
    }
    /**
     * @param userId
     * @returns UserCapturesSummaryResponseDto
     * @throws ApiError
     */
    public static capturesControllerGetUserSummaryV1(
        userId: string,
    ): CancelablePromise<UserCapturesSummaryResponseDto> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/captures/user/{userId}/summary',
            path: {
                'userId': userId,
            },
        });
    }
    /**
     * @param userId
     * @param gameId
     * @param moment
     * @param albumId
     * @param search
     * @param sort
     * @param cursor Opaque keyset cursor returned by the previous page's `nextCursor`. Takes precedence over `offset`.
     * @param offset
     * @param limit
     * @param excludeAlbumId Leave out captures already in this album (the album picker). Ignored for albums the viewer cannot see.
     * @returns PaginatedCapturesResponseDto
     * @throws ApiError
     */
    public static capturesControllerFindAllForUserV1(
        userId: string,
        gameId?: number,
        moment?: 'landscape' | 'boss' | 'photo_mode' | 'build' | 'achievement' | 'funny' | 'endgame',
        albumId?: string,
        search?: string,
        sort: 'newest' | 'oldest' | 'most_liked' = 'newest',
        cursor?: string,
        offset?: number,
        limit: number = 24,
        excludeAlbumId?: string,
    ): CancelablePromise<PaginatedCapturesResponseDto> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/captures/user/{userId}',
            path: {
                'userId': userId,
            },
            query: {
                'gameId': gameId,
                'moment': moment,
                'albumId': albumId,
                'search': search,
                'sort': sort,
                'cursor': cursor,
                'offset': offset,
                'limit': limit,
                'excludeAlbumId': excludeAlbumId,
            },
        });
    }
    /**
     * @param gameId
     * @returns GameCapturesSummaryResponseDto
     * @throws ApiError
     */
    public static capturesControllerGetGameSummaryV1(
        gameId: number,
    ): CancelablePromise<GameCapturesSummaryResponseDto> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/captures/game/{gameId}/summary',
            path: {
                'gameId': gameId,
            },
        });
    }
    /**
     * @param gameId
     * @param moment
     * @param sort `trending` weights likes and comments by recency and pages with `offset`; the other sorts page with `cursor`
     * @param cursor Opaque keyset cursor returned by the previous page's `nextCursor`. Only for `newest` and `most_liked`; takes precedence over `offset`.
     * @param offset
     * @param limit
     * @returns PaginatedCapturesResponseDto
     * @throws ApiError
     */
    public static capturesControllerFindAllForGameV1(
        gameId: number,
        moment?: 'landscape' | 'boss' | 'photo_mode' | 'build' | 'achievement' | 'funny' | 'endgame',
        sort: 'trending' | 'newest' | 'most_liked' = 'trending',
        cursor?: string,
        offset?: number,
        limit: number = 24,
    ): CancelablePromise<PaginatedCapturesResponseDto> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/captures/game/{gameId}',
            path: {
                'gameId': gameId,
            },
            query: {
                'moment': moment,
                'sort': sort,
                'cursor': cursor,
                'offset': offset,
                'limit': limit,
            },
        });
    }
    /**
     * @param requestBody
     * @returns BulkCaptureActionResponseDto
     * @throws ApiError
     */
    public static capturesControllerBulkActionV1(
        requestBody: BulkCaptureActionDto,
    ): CancelablePromise<BulkCaptureActionResponseDto> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/captures/bulk',
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param cursor Opaque keyset cursor returned by the previous page's `nextCursor`
     * @param limit
     * @returns PaginatedSavedCapturesResponseDto
     * @throws ApiError
     */
    public static capturesControllerFindSavedV1(
        cursor?: string,
        limit: number = 24,
    ): CancelablePromise<PaginatedSavedCapturesResponseDto> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/captures/saved',
            query: {
                'cursor': cursor,
                'limit': limit,
            },
        });
    }
    /**
     * @param id
     * @returns CaptureResponseDto
     * @throws ApiError
     */
    public static capturesControllerFindOneByIdV1(
        id: string,
    ): CancelablePromise<CaptureResponseDto> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/captures/{id}',
            path: {
                'id': id,
            },
        });
    }
    /**
     * @param id
     * @param requestBody
     * @returns CaptureResponseDto
     * @throws ApiError
     */
    public static capturesControllerUpdateV1(
        id: string,
        requestBody: UpdateCaptureDto,
    ): CancelablePromise<CaptureResponseDto> {
        return __request(OpenAPI, {
            method: 'PATCH',
            url: '/v1/captures/{id}',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param id
     * @returns void
     * @throws ApiError
     */
    public static capturesControllerRemoveV1(
        id: string,
    ): CancelablePromise<void> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/v1/captures/{id}',
            path: {
                'id': id,
            },
        });
    }
    /**
     * @param id
     * @returns CaptureLikeResponseDto
     * @throws ApiError
     */
    public static capturesControllerLikeV1(
        id: string,
    ): CancelablePromise<CaptureLikeResponseDto> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/captures/{id}/like',
            path: {
                'id': id,
            },
        });
    }
    /**
     * @param id
     * @returns CaptureLikeResponseDto
     * @throws ApiError
     */
    public static capturesControllerUnlikeV1(
        id: string,
    ): CancelablePromise<CaptureLikeResponseDto> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/v1/captures/{id}/like',
            path: {
                'id': id,
            },
        });
    }
    /**
     * @param id
     * @returns CaptureSaveResponseDto
     * @throws ApiError
     */
    public static capturesControllerSaveV1(
        id: string,
    ): CancelablePromise<CaptureSaveResponseDto> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/captures/{id}/save',
            path: {
                'id': id,
            },
        });
    }
    /**
     * @param id
     * @returns CaptureSaveResponseDto
     * @throws ApiError
     */
    public static capturesControllerUnsaveV1(
        id: string,
    ): CancelablePromise<CaptureSaveResponseDto> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/v1/captures/{id}/save',
            path: {
                'id': id,
            },
        });
    }
    /**
     * @param id
     * @param offset
     * @param limit
     * @returns PaginatedCaptureCommentsResponseDto
     * @throws ApiError
     */
    public static capturesControllerListCommentsV1(
        id: string,
        offset?: number,
        limit: number = 24,
    ): CancelablePromise<PaginatedCaptureCommentsResponseDto> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/v1/captures/{id}/comments',
            path: {
                'id': id,
            },
            query: {
                'offset': offset,
                'limit': limit,
            },
        });
    }
    /**
     * @param id
     * @param requestBody
     * @returns CaptureCommentResponseDto
     * @throws ApiError
     */
    public static capturesControllerAddCommentV1(
        id: string,
        requestBody: CreateCaptureCommentDto,
    ): CancelablePromise<CaptureCommentResponseDto> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/captures/{id}/comments',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
        });
    }
    /**
     * @param id
     * @param commentId
     * @returns CaptureCommentRemovedResponseDto
     * @throws ApiError
     */
    public static capturesControllerDeleteCommentV1(
        id: string,
        commentId: string,
    ): CancelablePromise<CaptureCommentRemovedResponseDto> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/v1/captures/{id}/comments/{commentId}',
            path: {
                'id': id,
                'commentId': commentId,
            },
        });
    }
    /**
     * @param id
     * @returns CaptureSpoilerFlagResponseDto
     * @throws ApiError
     */
    public static capturesControllerFlagSpoilerV1(
        id: string,
    ): CancelablePromise<CaptureSpoilerFlagResponseDto> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/captures/{id}/flag-spoiler',
            path: {
                'id': id,
            },
        });
    }
    /**
     * @param id
     * @param requestBody
     * @returns CaptureReportReceiptResponseDto
     * @throws ApiError
     */
    public static captureReportControllerReportCaptureV1(
        id: string,
        requestBody: ReportCaptureDto,
    ): CancelablePromise<CaptureReportReceiptResponseDto> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/v1/captures/{id}/report',
            path: {
                'id': id,
            },
            body: requestBody,
            mediaType: 'application/json',
        });
    }
}
