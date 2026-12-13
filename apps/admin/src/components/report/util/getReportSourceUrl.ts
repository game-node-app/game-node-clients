import { ReportDetailDto } from "@repo/wrapper/server";

type ReportSourceInput = Pick<
  ReportDetailDto,
  "contentExists" | "sourceType" | "targetId" | "targetSnapshot"
>;

/**
 * Link to the reported content on the main app. Only profiles can be linked
 * without a snapshot, and links are skipped once the content no longer exists.
 */
export function getReportSourceUrl(
  detail: ReportSourceInput,
): string | undefined {
  if (!detail.contentExists) {
    return undefined;
  }

  if (detail.sourceType === ReportDetailDto.sourceType.PROFILE) {
    return `/profile/${detail.targetId}`;
  }

  const snapshot = detail.targetSnapshot;
  if (!snapshot) {
    return undefined;
  }

  switch (detail.sourceType) {
    case ReportDetailDto.sourceType.REVIEW:
      return snapshot.gameId != null
        ? `/game/${snapshot.gameId}?reviewId=${detail.targetId}`
        : undefined;
    case ReportDetailDto.sourceType.POST:
      return `/posts?postId=${detail.targetId}`;
    case ReportDetailDto.sourceType.REVIEW_COMMENT:
      return snapshot.gameId != null && snapshot.rootId
        ? `/game/${snapshot.gameId}?reviewId=${snapshot.rootId}`
        : undefined;
    case ReportDetailDto.sourceType.ACTIVITY_COMMENT:
      return snapshot.rootId
        ? `/activity/detail/${snapshot.rootId}`
        : undefined;
    case ReportDetailDto.sourceType.POST_COMMENT:
      return snapshot.rootId ? `/posts?postId=${snapshot.rootId}` : undefined;
    case ReportDetailDto.sourceType.CAPTURE:
      return `/captures/${detail.targetId}`;
    case ReportDetailDto.sourceType.CAPTURE_COMMENT:
      return snapshot.rootId ? `/captures/${snapshot.rootId}` : undefined;
    default:
      return undefined;
  }
}
