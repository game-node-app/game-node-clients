import { cn } from "#@/util";
import type { ReactNode } from "react";

export interface PickerSuggestionCardProps {
  eyebrow: string;
  eyebrowTone: "brand" | "muted";
  title: string;
  description: string;
  /** TTB and owned platforms line, e.g. `~12 h · PC`. */
  meta?: string;
  /** The game cover; callers pass `<PickerCover variant="suggestion" />`. */
  cover: ReactNode;
  onClick?: () => void;
  className?: string;
}

/**
 * The home block suggestion card (design `Picker/Suggestion card`, 96×128
 * cover left of the text column). The whole card is the button.
 */
const PickerSuggestionCard = ({
  eyebrow,
  eyebrowTone,
  title,
  description,
  meta,
  cover,
  onClick,
  className,
}: PickerSuggestionCardProps) => {
  return (
    <button
      type={"button"}
      onClick={onClick}
      className={cn(
        "flex w-full items-start gap-3 rounded-lg border border-solid border-line bg-paper-5 p-3 text-left transition-colors",
        "hover:border-line-strong",
        "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
        className,
      )}
    >
      <span className={"shrink-0"}>{cover}</span>
      <span className={"flex min-w-0 flex-1 flex-col gap-1"}>
        <span
          className={cn(
            "text-[10px] font-semibold uppercase leading-none tracking-[0.6px]",
            eyebrowTone === "brand" ? "text-brand" : "text-dimmed",
          )}
        >
          {eyebrow}
        </span>
        <span
          className={"text-[16px] font-medium leading-[1.2] text-foreground"}
        >
          {title}
        </span>
        <span className={"text-[14px] leading-[1.43] text-dimmed"}>
          {description}
        </span>
        {meta && (
          <span className={"text-[12px] leading-none text-dimmed-2"}>
            {meta}
          </span>
        )}
      </span>
    </button>
  );
};

export { PickerSuggestionCard };
