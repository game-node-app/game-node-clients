import { RippleEffect } from "#@/components/general/RippleEffect";
import { Stack, Text } from "@mantine/core";
import { DetailsBoxProps } from "#@/components/general/DetailsBox";
import { cn } from "#@/util";

export const MobileDetailsBox = ({
  enabled = true,
  title,
  withDimmedTitle = false,
  withPadding = false,
  withBackground = false,
  withRipple = false,
  description,
  stackProps,
  children,
}: DetailsBoxProps) => {
  return (
    enabled && (
      <Stack
        {...stackProps}
        className={cn(
          "gap-2 w-full h-fit rounded-md",
          {
            "bg-paper-2": withBackground,
            "p-3": withPadding,
            "relative ion-activatable": withRipple,
          },
          stackProps?.className,
        )}
      >
        {withRipple && <RippleEffect className={"rounded-md"} />}
        <Text
          data-slot={withDimmedTitle ? "meta" : "section-header section-title"}
          className={
            withDimmedTitle
              ? "text-dimmed text-sm font-medium mb-1"
              : "text-[22px] font-bold leading-tight tracking-[-0.01em] text-foreground mb-1"
          }
        >
          {title}
        </Text>
        {description && (
          <Text className="text-sm text-dimmed mb-1">{description}</Text>
        )}
        {children}
      </Stack>
    )
  );
};
