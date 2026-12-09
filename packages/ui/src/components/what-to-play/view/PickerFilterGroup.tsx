import { cn } from "#@/util";
import { Text } from "@mantine/core";
import type { ReactNode } from "react";

export interface PickerFilterGroupProps {
  title: string;
  /** Inline hint right of the title; hidden below the `sm` breakpoint. */
  hint?: string;
  children: ReactNode;
  className?: string;
}

/**
 * One group of the filters step: a 14 px semibold title with an inline 12 px
 * dimmed hint and the chips below, wrapping with an 8 px gap.
 */
const PickerFilterGroup = ({
  title,
  hint,
  children,
  className,
}: PickerFilterGroupProps) => {
  return (
    <div className={cn("flex flex-col gap-[10px]", className)}>
      <div className={"flex flex-wrap items-baseline gap-2"}>
        <Text
          component={"h3"}
          className={"text-[14px] font-semibold leading-none text-foreground"}
        >
          {title}
        </Text>
        {hint && (
          <Text
            component={"p"}
            className={"hidden text-[12px] leading-none text-dimmed sm:block"}
          >
            {hint}
          </Text>
        )}
      </div>
      <div className={"flex flex-wrap gap-2"}>{children}</div>
    </div>
  );
};

export { PickerFilterGroup };
