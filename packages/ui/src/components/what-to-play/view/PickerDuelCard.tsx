import { cn } from "#@/util";
import type { ReactNode } from "react";

export interface PickerDuelCardProps {
  /** The game artwork; callers pass `<PickerCover variant="duel" />`. */
  cover: ReactNode;
  title: string;
  /** Year, genre, platform and TTB line, e.g. `2019 · Ação · PC · ~18 h`. */
  meta?: string;
  selected?: boolean;
  onClick?: () => void;
  className?: string;
}

/**
 * One side of the duel (design `Picker/Duel card`): full-width cover on top,
 * name and meta below. Hovering, focusing or selecting it draws the 2 px brand
 * border.
 */
const PickerDuelCard = ({
  cover,
  title,
  meta,
  selected = false,
  onClick,
  className,
}: PickerDuelCardProps) => {
  return (
    <button
      type={"button"}
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "flex min-w-0 flex-1 flex-col gap-2 rounded-lg border border-solid border-line bg-paper-5 p-3 text-left transition-colors",
        "hover:outline hover:outline-2 hover:-outline-offset-2 hover:outline-brand",
        "focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand",
        selected && "outline outline-2 -outline-offset-2 outline-brand",
        className,
      )}
    >
      <span className={"w-full shrink-0"}>{cover}</span>
      <span className={"flex min-w-0 flex-col gap-1"}>
        <span
          className={
            "truncate text-[16px] font-medium leading-[1.2] text-foreground"
          }
        >
          {title}
        </span>
        {meta && (
          <span className={"truncate text-[12px] leading-none text-dimmed"}>
            {meta}
          </span>
        )}
      </span>
    </button>
  );
};

export { PickerDuelCard };
