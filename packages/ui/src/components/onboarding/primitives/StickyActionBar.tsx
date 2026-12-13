import type { ReactNode } from "react";
import { cn } from "#@/util";
import classes from "./StickyActionBar.module.css";

export interface StickyActionBarProps {
  children: ReactNode;
  className?: string;
}

/**
 * Bottom action bar of the compact flow. Sticks to the bottom of the scroll
 * container and reserves the device safe area below its content.
 */
export function StickyActionBar({ children, className }: StickyActionBarProps) {
  return <div className={cn(classes.bar, className)}>{children}</div>;
}
