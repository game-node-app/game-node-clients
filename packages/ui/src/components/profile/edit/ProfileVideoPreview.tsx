import type { CSSProperties } from "react";
import { cn } from "#@/util";
import {
  normalizeVideoCrop,
  type VideoCropArea,
} from "#@/components/profile/util/normalizeVideoCrop";

export interface ProfileVideoPreviewProps {
  src: string;
  /** Output aspect ratio of the slot (1 for avatars, 1280/548 for banners). */
  aspect: number;
  /** GIFs render as `<img>`; `<video>` cannot open them. */
  isGif?: boolean;
  /** Selected crop; without one the media is centred, as the server does. */
  crop?: VideoCropArea;
  className?: string;
}

/** Scales and shifts the media so only the crop is visible in the frame. */
function getCropStyle(crop: VideoCropArea): CSSProperties {
  const { x, y, width, height } = normalizeVideoCrop(crop);

  return {
    width: `${100 / width}%`,
    height: `${100 / height}%`,
    left: `${(-x / width) * 100}%`,
    top: `${(-y / height) * 100}%`,
  };
}

/** Local preview of a selected video or GIF, framed as it will be published. */
export function ProfileVideoPreview({
  src,
  aspect,
  isGif = false,
  crop,
  className,
}: ProfileVideoPreviewProps) {
  const mediaProps = {
    "data-testid": "profile-video-preview",
    src,
    className: cn(
      "absolute max-w-none",
      crop ? "object-fill" : "inset-0 h-full w-full object-cover",
    ),
    style: crop && getCropStyle(crop),
  };

  return (
    <div
      className={cn("relative w-full overflow-hidden", className)}
      style={{ aspectRatio: String(aspect) }}
    >
      {isGif ? (
        <img {...mediaProps} alt={""} />
      ) : (
        <video {...mediaProps} muted loop playsInline autoPlay />
      )}
    </div>
  );
}
