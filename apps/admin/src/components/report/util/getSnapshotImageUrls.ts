import { ReportDetailDto } from "@repo/wrapper/server";
import { getCaptureImageUrl, getS3StoredUpload } from "@repo/ui";

export interface SnapshotImageSource {
  sourceType: string;
  targetSnapshot: { images?: Array<string> | null } | null;
}

/**
 * Resolves the snapshot image keys of profile and capture targets to image URLs. Other source
 * types keep their media inside the editor HTML, so they have no separate snapshot images.
 */
export function getSnapshotImageUrls(source: SnapshotImageSource): string[] {
  const keys = source.targetSnapshot?.images ?? [];

  return keys.flatMap((key) => {
    switch (source.sourceType) {
      case ReportDetailDto.sourceType.PROFILE:
        return [getS3StoredUpload(key)];
      case ReportDetailDto.sourceType.CAPTURE:
      case ReportDetailDto.sourceType.CAPTURE_COMMENT: {
        const url = getCaptureImageUrl(key);
        return url ? [url] : [];
      }
      default:
        return [];
    }
  });
}
