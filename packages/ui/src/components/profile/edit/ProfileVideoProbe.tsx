export interface ProfileVideoProbeProps {
  src: string;
  /** GIFs are images, so they are probed with an `<img>` instead of `<video>`. */
  isGif?: boolean;
  /** `true` when metadata loaded, `false` when the device cannot preview it. */
  onResult: (previewable: boolean) => void;
}

const hiddenProbeStyle = {
  position: "absolute",
  width: 1,
  height: 1,
  opacity: 0,
  pointerEvents: "none",
} as const;

/**
 * Off-screen `<video>` (or `<img>` for GIFs) that decides whether the selected
 * file can be framed locally. HEVC, MOV or Matroska files may be valid on the
 * server but not playable in the current browser, in which case the uploader
 * skips cropping.
 *
 * It stays in the layout (transparent, 1px) instead of `display: none`, so
 * browsers still fetch metadata.
 */
export function ProfileVideoProbe({
  src,
  isGif = false,
  onResult,
}: ProfileVideoProbeProps) {
  if (isGif) {
    return (
      <img
        data-testid={"profile-video-probe"}
        src={src}
        alt={""}
        aria-hidden={true}
        style={hiddenProbeStyle}
        onLoad={() => onResult(true)}
        onError={() => onResult(false)}
      />
    );
  }

  return (
    <video
      data-testid={"profile-video-probe"}
      src={src}
      preload={"metadata"}
      muted
      playsInline
      aria-hidden={true}
      style={hiddenProbeStyle}
      onLoadedMetadata={() => onResult(true)}
      onError={() => onResult(false)}
    />
  );
}
