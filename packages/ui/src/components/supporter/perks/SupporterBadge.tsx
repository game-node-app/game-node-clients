import { Box, Group, Text, Tooltip } from "@mantine/core";
import { IconCrown } from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import { useOnMobilePlatform } from "#@/components/general/hooks/useOnMobilePlatform";
import { cn } from "#@/util";
import {
  ACCENT_INK_CLASS,
  PREMIUM_TEXT_HEX,
  getAccentInk,
  getAccentInkStyle,
} from "./accentColor";
import type { ActiveSupporterPerks } from "./supporterPerks";

export interface SupporterBadgeProps {
  /**
   * `full` is the profile header pill, `text` the same crown and label with no
   * box, `compact` the crown shown in lists.
   */
  variant: "full" | "compact" | "text";
  perks: ActiveSupporterPerks | null;
  className?: string;
}

const PREMIUM_COLORS = {
  backgroundColor: "color-mix(in srgb, var(--gn-premium) 16%, transparent)",
  borderColor: "color-mix(in srgb, var(--gn-premium) 45%, transparent)",
} as const;

const PREMIUM_INK = getAccentInk(PREMIUM_TEXT_HEX);

/**
 * Supporter badge (design D4). The caller decides whether the perk is on; the
 * component only renders it for a non-null perks object. Colors follow the
 * profile theme when it is on, and the premium violet otherwise.
 */
export function SupporterBadge({
  variant,
  perks,
  className,
}: SupporterBadgeProps) {
  const { t } = useTranslation();
  const onMobilePlatform = useOnMobilePlatform();
  const label = t("supporter.badge.label");

  if (!perks) return null;

  const fills = perks.theme
    ? {
        backgroundColor: perks.accentSoft,
        borderColor: perks.accentBorder,
      }
    : PREMIUM_COLORS;
  const inkStyle = getAccentInkStyle(
    perks.theme ? perks.accentInk : PREMIUM_INK,
  );

  if (variant === "compact") {
    const icon = (
      <Box
        component={"span"}
        role={"img"}
        aria-label={label}
        data-testid={"supporter-badge-compact"}
        className={cn(
          "inline-flex shrink-0 items-center",
          ACCENT_INK_CLASS,
          className,
        )}
        style={inkStyle}
      >
        <IconCrown size={14} stroke={2} aria-hidden />
      </Box>
    );

    return onMobilePlatform ? icon : <Tooltip label={label}>{icon}</Tooltip>;
  }

  if (variant === "text") {
    return (
      <Group
        gap={6}
        wrap={"nowrap"}
        data-testid={"supporter-badge"}
        className={cn(ACCENT_INK_CLASS, className)}
        style={inkStyle}
      >
        <IconCrown size={16} stroke={2} aria-hidden />
        <Text component={"span"} fz={13} fw={600} c={"inherit"}>
          {label}
        </Text>
      </Group>
    );
  }

  return (
    <Group
      gap={4}
      wrap={"nowrap"}
      align={"center"}
      data-testid={"supporter-badge"}
      className={cn(
        "h-5 shrink-0 rounded border border-solid px-1.5",
        ACCENT_INK_CLASS,
        className,
      )}
      style={{ ...fills, ...inkStyle }}
    >
      <IconCrown size={13} stroke={2} aria-hidden />
      <Text component={"span"} fz={11} fw={600} lh={"normal"} c={"inherit"}>
        {label}
      </Text>
    </Group>
  );
}
