import { useTranslation } from "@repo/locales";
import { cn } from "#@/util";
import {
  LIBRARY_STATE_BODY_CLASS,
  LIBRARY_STATE_FRAME_CLASS,
  LIBRARY_STATE_SECONDARY_BUTTON_CLASS,
  LIBRARY_STATE_TITLE_CLASS,
} from "./statesShared";

export interface LibraryErrorStateProps {
  onRetry?: () => void;
  title?: string;
  description?: string;
  retryLabel?: string;
  className?: string;
}

/**
 * Figma "Erro ao carregar": the failure copy plus a retry action. Filters and
 * the current view stay in the URL, so retrying re-requests the same page.
 */
export function LibraryErrorState({
  onRetry,
  title,
  description,
  retryLabel,
  className,
}: LibraryErrorStateProps) {
  const { t } = useTranslation();

  return (
    <div
      className={cn(LIBRARY_STATE_FRAME_CLASS, className)}
      data-slot="library-error-state"
    >
      <p className={LIBRARY_STATE_TITLE_CLASS}>
        {title ?? t("library.states.error.title")}
      </p>
      <p className={LIBRARY_STATE_BODY_CLASS}>
        {description ?? t("library.states.error.description")}
      </p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className={LIBRARY_STATE_SECONDARY_BUTTON_CLASS}
        >
          {retryLabel ?? t("library.states.error.retry")}
        </button>
      ) : null}
    </div>
  );
}
