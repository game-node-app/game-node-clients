import type { ReactNode } from "react";
import { cn } from "#@/util";
import type { OnboardingStoreState } from "../types";
import classes from "./StoreConnectRow.module.css";

export interface StoreConnectRowProps {
  /** Brand mark of the store, drawn with `currentColor`. */
  icon: ReactNode;
  name: string;
  description: string;
  state: OnboardingStoreState;
  actionLabel: string;
  onAction?: () => void;
  disabled?: boolean;
  className?: string;
}

/**
 * One store of the connection list: icon tile, name and what gets imported,
 * plus the action pill of its state. The action region is a live region so a
 * sync finishing is announced. The action is a real button with a 44px target
 * on the narrow layout.
 */
export function StoreConnectRow({
  icon,
  name,
  description,
  state,
  actionLabel,
  onAction,
  disabled = false,
  className,
}: StoreConnectRowProps) {
  return (
    <div className={cn(classes.row, classes[state], className)}>
      <span className={classes.iconTile} aria-hidden="true">
        {icon}
      </span>

      <div className={classes.info}>
        <span className={classes.name}>{name}</span>
        <span
          className={classes.description}
          aria-live={state === "syncing" ? "polite" : undefined}
        >
          {description}
        </span>
      </div>

      <div className={classes.actionSlot} aria-live="polite">
        {onAction ? (
          <button
            type="button"
            className={classes.action}
            onClick={onAction}
            disabled={disabled}
          >
            {actionLabel}
          </button>
        ) : (
          <span className={cn(classes.action, classes.staticAction)}>
            {actionLabel}
          </span>
        )}
      </div>
    </div>
  );
}
