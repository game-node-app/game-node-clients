import { ReportDetailDto } from "@repo/wrapper/server";

/**
 * Source types whose snapshot text is editor HTML rather than plain text.
 */
export const HTML_SOURCE_TYPES: ReadonlySet<string> = new Set([
  ReportDetailDto.sourceType.REVIEW,
  ReportDetailDto.sourceType.POST,
  ReportDetailDto.sourceType.REVIEW_COMMENT,
  ReportDetailDto.sourceType.ACTIVITY_COMMENT,
  ReportDetailDto.sourceType.POST_COMMENT,
]);
