import { cn } from "#@/util";

export interface ProfileVideoPreviewProps {
  src: string;
  /** Output aspect ratio of the slot (1 for avatars, 1280/548 for banners). */
  aspect: number;
  /** GIFs render as `<img>`; `<video>` cannot open them. */
  isGif?: boolean;
  className?: string;
}

/** Local preview of a selected video or GIF, filling the slot's crop area. */
export function ProfileVideoPreview({
  src,
  aspect,
  isGif = false,
  className,
}: ProfileVideoPreviewProps) {
  if (isGif) {
    return (
      <img
        data-testid={"profile-video-preview"}
        src={src}
        alt={""}
        className={cn("w-full object-cover", className)}
        style={{ aspectRatio: String(aspect) }}
      />
    );
  }

  return (
    <video
      data-testid={"profile-video-preview"}
      src={src}
      muted
      loop
      playsInline
      autoPlay
      className={cn("w-full object-cover", className)}
      style={{ aspectRatio: String(aspect) }}
    />
  );
}
