import { Stack, Text, UnstyledButton } from "@mantine/core";
import { IconChevronRight } from "@tabler/icons-react";
import { cn } from "#@/util";

export interface ProfileViewNavbarItemProps {
  label: string;
  count?: string;
  active: boolean;
  onClick: () => void;
  /** Section id, for themes that draw an icon per section. */
  tab?: string;
}

const ProfileViewNavbarItem = ({
  label,
  count,
  active,
  onClick,
}: ProfileViewNavbarItemProps) => (
  <UnstyledButton
    onClick={onClick}
    aria-current={active ? "page" : undefined}
    className="min-w-0 rounded-md px-0.5 py-1 text-foreground transition-colors hover:bg-paper-3 aria-[current=page]:bg-paper-4 sm:px-4"
  >
    <Stack gap={2} align="center">
      <Text
        component="span"
        fw={600}
        className="text-[clamp(1.125rem,6vw,1.75rem)] leading-none tracking-tight tabular-nums [font-variation-settings:'wdth'_75] sm:text-[2.5rem]"
      >
        {count ?? "—"}
      </Text>
      <Text
        component="span"
        className={cn(
          "flex w-full items-center justify-center text-center text-xs leading-[1.15] [overflow-wrap:anywhere] sm:w-auto sm:gap-1 sm:text-sm",
          active ? "text-foreground" : "text-subtle",
        )}
      >
        {label}
        <IconChevronRight
          size={14}
          className="hidden shrink-0 sm:block"
          aria-hidden
        />
      </Text>
    </Stack>
  </UnstyledButton>
);

export { ProfileViewNavbarItem };
