export interface FeedNoticeMessageProps {
  text: string;
  actionLabel?: string;
  onAction?: () => void;
}

/**
 * Notification body with a trailing action ("Ver", "Tentar"). Mantine's
 * notification component has no action slot in this version, so the action is
 * part of the message node.
 */
export function FeedNoticeMessage({
  text,
  actionLabel,
  onAction,
}: FeedNoticeMessageProps) {
  return (
    <span
      className={"flex items-center justify-between gap-3"}
      data-slot={"feed-notice"}
    >
      <span className={"min-w-0"}>{text}</span>
      {actionLabel && onAction ? (
        <button
          type={"button"}
          data-slot={"feed-notice-action"}
          className={
            "text-[var(--gn-brand-light-text)] shrink-0 cursor-pointer border-0 bg-transparent p-0 text-sm font-semibold"
          }
          onClick={onAction}
        >
          {actionLabel}
        </button>
      ) : null}
    </span>
  );
}
