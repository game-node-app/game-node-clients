import { cn } from "#@/util";
import { IconCheck } from "@tabler/icons-react";
import type { ReactNode } from "react";

export interface PickerReasonProps {
  children: ReactNode;
  className?: string;
}

/**
 * One "why this game" line of the result step: a success-tinted check icon
 * and a 14 px body text.
 */
const PickerReason = ({ children, className }: PickerReasonProps) => {
  return (
    <div className={cn("flex items-start gap-2", className)}>
      <IconCheck
        size={16}
        stroke={2.5}
        aria-hidden={true}
        className={"mt-[1px] shrink-0 text-status-success-text"}
      />
      <span className={"text-[14px] leading-[1.43] text-foreground"}>
        {children}
      </span>
    </div>
  );
};

export { PickerReason };
