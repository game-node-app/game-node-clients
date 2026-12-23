import { ActionIcon } from "@mantine/core";
import { IconLayoutColumns, IconLayoutList } from "@tabler/icons-react";

interface Props {
  hidden: boolean;
  /** What the click will do. */
  label: string;
  onClick: () => void;
  /** Sets from which breakpoint the side columns exist. */
  className?: string;
}

/** Header button that hides or shows the side cards of a feed. */
export function SideCardsToggle({ hidden, label, onClick, className }: Props) {
  return (
    <ActionIcon
      variant={"subtle"}
      color={"gray"}
      size={"xl"}
      radius={"xl"}
      aria-label={label}
      title={label}
      aria-pressed={!hidden}
      onClick={onClick}
      className={className}
    >
      {hidden ? (
        <IconLayoutColumns size={20} aria-hidden />
      ) : (
        <IconLayoutList size={20} aria-hidden />
      )}
    </ActionIcon>
  );
}
