import type { ComponentProps } from "react";
import { DailyCardMark } from "#@/components/daily/cards/DailyCardMark";
import { cn } from "#@/util/cn";

interface Props extends ComponentProps<"button"> {
  selected?: boolean;
}

/**
 * A light answer card from the hand. On phones it is a full-width strip, so the
 * whole hand reads at a glance; from `sm` up, a card tilted on the table.
 */
const DailyCardButton = ({
  selected,
  className,
  children,
  ...others
}: Props) => (
  <button
    type={"button"}
    className={cn(
      "flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 rounded-[14px] border-0 bg-foreground px-3.5 py-2.5 text-left text-paper-8 shadow-lg transition-transform duration-200 sm:aspect-[5/7] sm:w-[calc(25%-0.75rem)] sm:max-w-[146px] sm:flex-col sm:items-stretch sm:p-3 sm:even:rotate-2 sm:odd:-rotate-2 sm:hover:-translate-y-2 sm:hover:rotate-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus focus-visible:outline-solid disabled:cursor-default disabled:opacity-60 motion-reduce:transition-none",
      selected &&
        "outline-4 outline-offset-2 outline-brand-5 outline-solid sm:-translate-y-3 sm:even:rotate-0 sm:odd:rotate-0",
      className,
    )}
    {...others}
  >
    <span className={"text-sm font-bold sm:text-[15px] leading-snug"}>{children}</span>
    <span className={"hidden sm:block"}>
      <DailyCardMark />
    </span>
  </button>
);

export { DailyCardButton };
