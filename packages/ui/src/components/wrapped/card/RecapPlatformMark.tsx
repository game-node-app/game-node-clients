import {
  displayStyle,
  RECAP_COLORS,
} from "#@/components/wrapped/card/recapCardTheme";
import {
  getPlatformIconName,
  getPlatformShortName,
} from "#@/components/wrapped/util/recapPlatform";
import { getServerStoredIcon } from "#@/util";

interface Props {
  name: string | null | undefined;
  /** Font size of the name, in card pixels. The icon follows it. */
  size: number;
  color?: string;
  /**
   * Width the mark has to fit in, in card pixels. The font shrinks until the
   * icon, the gap and the whole name fit, so a short name such as "PS5" is
   * never clipped by the clamp below.
   */
  maxWidth?: number;
}

/** Platform logo; the name only when there is no logo for it. */
export function RecapPlatformMark({
  name,
  size,
  color = RECAP_COLORS.cream,
  maxWidth,
}: Props) {
  const iconName = getPlatformIconName(name);
  const label = getPlatformShortName(name) ?? "-";
  // Em widths: icon 1.15, gap 0.3 and ~0.6 per character of the display font.
  const emWidth = iconName ? 1.15 : 0.6 * Math.max(label.length, 1);
  const fitted = maxWidth ? Math.floor(maxWidth / emWidth) : size;
  const fontSize = Math.max(12, Math.min(size, fitted));
  const iconSize = Math.round(fontSize * 1.15);

  return (
    <div
      className={"flex items-center"}
      style={{ gap: Math.round(fontSize * 0.3) }}
    >
      {iconName && (
        <img
          src={getServerStoredIcon(iconName)}
          alt={label}
          className={"shrink-0 pointer-events-none"}
          style={{ width: iconSize, height: iconSize, objectFit: "contain" }}
        />
      )}
      {!iconName && (
        <span
          className={"line-clamp-2 min-w-0"}
          style={displayStyle(fontSize, color)}
        >
          {label}
        </span>
      )}
    </div>
  );
}
