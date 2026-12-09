import {
  GAME_COVER_PLACEHOLDER,
  useGameCoverImage,
} from "#@/components/game/hooks/useGameCoverImage";
import { ImageSize } from "#@/components/game/util/getSizedImageUrl";
import type { TGameOrSearchGame } from "#@/components/game/util/types";
import { cn } from "#@/util";
import { Image } from "@mantine/core";

export type PickerCoverVariant = "suggestion" | "result" | "duel";

/** Fixed cover frames of the design: 96×128, 180×240 and full-width×172. */
const VARIANT_CLASSES: Record<PickerCoverVariant, string> = {
  suggestion: "h-32 w-24 rounded-sm",
  result: "h-[240px] w-[180px] rounded-lg",
  duel: "h-[172px] w-full rounded-lg",
};

export interface PickerCoverProps {
  game?: TGameOrSearchGame | null;
  variant?: PickerCoverVariant;
  className?: string;
}

/**
 * Game cover with the picker's fixed frames, without a nested link so it can
 * live inside the clickable cards. Decorative: the card already exposes the
 * game name, so the image has an empty `alt`.
 */
const PickerCover = ({
  game,
  variant = "suggestion",
  className,
}: PickerCoverProps) => {
  const { src, onError } = useGameCoverImage(game, ImageSize.COVER_BIG_2X);

  return (
    <Image
      src={src ?? GAME_COVER_PLACEHOLDER}
      alt={""}
      onError={onError}
      loading={"lazy"}
      decoding={"async"}
      className={cn(
        "shrink-0 object-cover",
        VARIANT_CLASSES[variant],
        className,
      )}
    />
  );
};

export { PickerCover };
