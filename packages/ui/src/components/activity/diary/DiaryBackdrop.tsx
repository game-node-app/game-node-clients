import {
  getCaptureCropStyle,
  getCaptureImageUrl,
} from "#@/components/captures/util/captureConstants";
import { useUserProfile } from "#@/components/profile/hooks/useUserProfile";
import { getS3StoredUpload } from "#@/util/getServerStoredImages";

/**
 * The author's profile cover behind a diary entry: the chosen capture, or the
 * uploaded banner. The veil is the card's own surface, so theme text stays
 * readable over it. Must sit inside a positioned, isolated frame.
 */
export function DiaryBackdrop({ userId }: { userId: string }) {
  // Profile reads of one page of entries go out as a single batch.
  const { data: profile } = useUserProfile(userId);
  const cover = profile?.coverCapture;
  const coverUrl = getCaptureImageUrl(cover?.imageUrl);
  const banner = profile?.banner;
  const source =
    coverUrl ??
    (banner
      ? getS3StoredUpload(`${banner.filename}.${banner.extension}`)
      : undefined);

  if (!source) return null;

  return (
    <div
      aria-hidden
      data-slot={"activity-diary-backdrop"}
      className={"pointer-events-none absolute inset-0 -z-10 overflow-hidden"}
    >
      <img
        src={source}
        alt={""}
        loading={"lazy"}
        decoding={"async"}
        style={coverUrl ? getCaptureCropStyle(cover?.crop) : undefined}
        className={"absolute inset-0 h-full w-full object-cover"}
      />
      <div
        className={
          "absolute inset-0 bg-gradient-to-r from-paper-2 via-paper-2/90 to-paper-2/80"
        }
      />
    </div>
  );
}
