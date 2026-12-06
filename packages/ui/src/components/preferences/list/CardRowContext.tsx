import { createContext, useContext } from "react";
import type { ReactNode } from "react";

export interface CardRowShellProps {
  /** Router destination, already resolved through `resolveHref`. */
  href?: string;
  onClick?: () => void;
  /** Rendered inside the shell; the leading `modal` node sits outside the row layout. */
  modal?: ReactNode;
  children: ReactNode;
}

export interface PreferencesSelectProps {
  ariaLabel: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}

/**
 * Per-app hooks for the shared Preferences list. The web renders plain markup; the mobile app
 * plugs an `IonItem` shell, an `IonSelect`, tab-aware hrefs and the native browser here.
 */
export interface PreferencesListContextValue {
  /** Replaces the default row container (e.g. IonItem). */
  Shell?: (props: CardRowShellProps) => ReactNode;
  /** Replaces the default select control. */
  Select?: (props: PreferencesSelectProps) => ReactNode;
  resolveHref?: (href: string) => string;
  isNativePlatform?: boolean;
  /** Opens an external URL natively (web falls back to the default redirect). */
  openExternal?: (url: string) => Promise<void>;
}

export const PreferencesListContext = createContext<PreferencesListContextValue>(
  {},
);

export const usePreferencesList = () => useContext(PreferencesListContext);
