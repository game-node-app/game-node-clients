import { Button, Group, Text } from "@mantine/core";

export interface SavedCaptureToastProps {
  message: string;
  actionLabel: string;
  onAction: () => void;
}

/**
 * Toast body of a successful save: the confirmation plus the "View saved"
 * action that opens the private saved list. Lives in a `.tsx` file because
 * Mantine's polymorphic components cannot be built with `createElement`.
 */
export function SavedCaptureToast({
  message,
  actionLabel,
  onAction,
}: SavedCaptureToastProps) {
  return (
    <Group gap="xs" wrap="nowrap">
      <Text size="sm">{message}</Text>
      <Button variant="subtle" size="compact-sm" onClick={onAction}>
        {actionLabel}
      </Button>
    </Group>
  );
}
