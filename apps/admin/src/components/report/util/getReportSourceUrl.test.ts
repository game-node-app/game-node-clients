import { ReportDetailDto } from "@repo/wrapper/server";
import { getReportSourceUrl } from "./getReportSourceUrl";

const createDetail = (
  overrides: Partial<ReportDetailDto> = {},
): ReportDetailDto => ({
  id: 1,
  sourceType: ReportDetailDto.sourceType.REVIEW,
  targetId: "target-id",
  targetProfileUserId: "author-id",
  targetSnapshot: {},
  contentExists: true,
  isClosed: false,
  contentAction: null,
  userAction: null,
  closeProfileUserId: null,
  decidedAt: null,
  reports: [],
  ...overrides,
});

describe("getReportSourceUrl", () => {
  it.each<[string, Partial<ReportDetailDto>, string]>([
    [
      "review",
      {
        sourceType: ReportDetailDto.sourceType.REVIEW,
        targetId: "review-1",
        targetSnapshot: { gameId: 42 },
      },
      "/game/42?reviewId=review-1",
    ],
    [
      "profile without a snapshot",
      {
        sourceType: ReportDetailDto.sourceType.PROFILE,
        targetId: "user-1",
        targetSnapshot: null,
      },
      "/profile/user-1",
    ],
    [
      "profile with a snapshot",
      {
        sourceType: ReportDetailDto.sourceType.PROFILE,
        targetId: "user-1",
        targetSnapshot: { username: "someone" },
      },
      "/profile/user-1",
    ],
    [
      "post",
      {
        sourceType: ReportDetailDto.sourceType.POST,
        targetId: "post-1",
        targetSnapshot: {},
      },
      "/posts?postId=post-1",
    ],
    [
      "review_comment",
      {
        sourceType: ReportDetailDto.sourceType.REVIEW_COMMENT,
        targetId: "comment-1",
        targetSnapshot: { gameId: 7, rootId: "review-2" },
      },
      "/game/7?reviewId=review-2",
    ],
    [
      "activity_comment",
      {
        sourceType: ReportDetailDto.sourceType.ACTIVITY_COMMENT,
        targetId: "comment-1",
        targetSnapshot: { rootId: "activity-1" },
      },
      "/activity/detail/activity-1",
    ],
    [
      "post_comment",
      {
        sourceType: ReportDetailDto.sourceType.POST_COMMENT,
        targetId: "comment-1",
        targetSnapshot: { rootId: "post-2" },
      },
      "/posts?postId=post-2",
    ],
    [
      "capture",
      {
        sourceType: ReportDetailDto.sourceType.CAPTURE,
        targetId: "capture-1",
        targetSnapshot: {},
      },
      "/captures/capture-1",
    ],
    [
      "capture_comment",
      {
        sourceType: ReportDetailDto.sourceType.CAPTURE_COMMENT,
        targetId: "comment-1",
        targetSnapshot: { rootId: "capture-2" },
      },
      "/captures/capture-2",
    ],
  ])("links %s", (_label, overrides, expected) => {
    expect(getReportSourceUrl(createDetail(overrides))).toBe(expected);
  });

  it.each<[string, Partial<ReportDetailDto>]>([
    [
      "review without a game id",
      {
        sourceType: ReportDetailDto.sourceType.REVIEW,
        targetSnapshot: {},
      },
    ],
    [
      "review_comment without a game id",
      {
        sourceType: ReportDetailDto.sourceType.REVIEW_COMMENT,
        targetSnapshot: { rootId: "review-2" },
      },
    ],
    [
      "review_comment without a root id",
      {
        sourceType: ReportDetailDto.sourceType.REVIEW_COMMENT,
        targetSnapshot: { gameId: 7 },
      },
    ],
    [
      "activity_comment without a root id",
      {
        sourceType: ReportDetailDto.sourceType.ACTIVITY_COMMENT,
        targetSnapshot: {},
      },
    ],
    [
      "post_comment without a root id",
      {
        sourceType: ReportDetailDto.sourceType.POST_COMMENT,
        targetSnapshot: {},
      },
    ],
    [
      "capture_comment without a root id",
      {
        sourceType: ReportDetailDto.sourceType.CAPTURE_COMMENT,
        targetSnapshot: {},
      },
    ],
    [
      "review without a snapshot",
      {
        sourceType: ReportDetailDto.sourceType.REVIEW,
        targetSnapshot: null,
      },
    ],
    [
      "post without a snapshot",
      {
        sourceType: ReportDetailDto.sourceType.POST,
        targetSnapshot: null,
      },
    ],
    [
      "review_comment without a snapshot",
      {
        sourceType: ReportDetailDto.sourceType.REVIEW_COMMENT,
        targetSnapshot: null,
      },
    ],
    [
      "activity_comment without a snapshot",
      {
        sourceType: ReportDetailDto.sourceType.ACTIVITY_COMMENT,
        targetSnapshot: null,
      },
    ],
    [
      "post_comment without a snapshot",
      {
        sourceType: ReportDetailDto.sourceType.POST_COMMENT,
        targetSnapshot: null,
      },
    ],
    [
      "capture without a snapshot",
      {
        sourceType: ReportDetailDto.sourceType.CAPTURE,
        targetSnapshot: null,
      },
    ],
    [
      "capture_comment without a snapshot",
      {
        sourceType: ReportDetailDto.sourceType.CAPTURE_COMMENT,
        targetSnapshot: null,
      },
    ],
    [
      "profile whose content no longer exists",
      {
        sourceType: ReportDetailDto.sourceType.PROFILE,
        targetSnapshot: null,
        contentExists: false,
      },
    ],
    [
      "review whose content no longer exists",
      {
        sourceType: ReportDetailDto.sourceType.REVIEW,
        targetSnapshot: { gameId: 42 },
        contentExists: false,
      },
    ],
  ])("returns undefined for %s", (_label, overrides) => {
    expect(getReportSourceUrl(createDetail(overrides))).toBeUndefined();
  });
});
