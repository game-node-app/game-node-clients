import {
  IconBrandSteam,
  IconBrandWindows,
  IconBrandXbox,
  IconDeviceGamepad2,
  IconDeviceNintendo,
} from "@tabler/icons-react";
import { cn } from "#@/util";

export interface PlatformIconProps {
  name: string;
  abbreviation?: string;
  size?: number;
  className?: string;
}

/**
 * Best-effort platform glyph shared by the filter rows, table and covers. `@tabler/icons-react` has no
 * PlayStation/Nintendo brand icons in this version, so those fall back to the
 * generic gamepad.
 */
export function PlatformIcon({
  name,
  abbreviation,
  size = 14,
  className,
}: PlatformIconProps) {
  const haystack = `${name} ${abbreviation ?? ""}`.toLowerCase();
  const Icon = /windows|\bpc\b/.test(haystack)
    ? IconBrandWindows
    : /xbox/.test(haystack)
      ? IconBrandXbox
      : /steam|linux|deck/.test(haystack)
        ? IconBrandSteam
        : /nintendo|switch/.test(haystack)
          ? IconDeviceNintendo
          : IconDeviceGamepad2;

  return (
    <Icon
      size={size}
      aria-hidden
      className={cn("shrink-0 text-nav-muted", className)}
    />
  );
}
