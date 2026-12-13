import type { ReactNode } from "react";
import { Button, Text, Title } from "@mantine/core";
import { cn } from "#@/util";
import { useOnboarding } from "../context/OnboardingProvider";
import { StickyActionBar } from "../primitives/StickyActionBar";
import classes from "./steps.module.css";

export interface StepScaffoldProps {
  title: string;
  description: string;
  primaryLabel: string;
  onPrimary: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
  /** Larger welcome headline. */
  hero?: boolean;
  /** Disables the primary action while its request runs. */
  busy?: boolean;
  children?: ReactNode;
  className?: string;
}

/**
 * Shared skeleton of a step: heading, description, an optional body and the
 * action row. Steps keep ownership of their CTA placement (wide row, compact
 * sticky bar); only the typography and the one-primary-button rule live here.
 */
export function StepScaffold({
  title,
  description,
  primaryLabel,
  onPrimary,
  secondaryLabel,
  onSecondary,
  hero = false,
  busy = false,
  children,
  className,
}: StepScaffoldProps) {
  const { isCompact } = useOnboarding();

  const primary = (
    <Button
      color="brand"
      radius="md"
      size="md"
      loading={busy}
      onClick={onPrimary}
    >
      {primaryLabel}
    </Button>
  );

  const secondary =
    secondaryLabel && onSecondary ? (
      <Button
        variant="subtle"
        color="gray"
        radius="md"
        size="md"
        onClick={onSecondary}
      >
        {secondaryLabel}
      </Button>
    ) : null;

  return (
    <div className={cn(classes.step, isCompact && classes.compact, className)}>
      <header className={classes.header}>
        <Title
          order={1}
          className={cn(classes.title, hero && classes.titleHero)}
        >
          {title}
        </Title>
        <Text component="p" className={classes.description}>
          {description}
        </Text>
      </header>

      {children ? <div className={classes.body}>{children}</div> : null}

      {isCompact ? (
        <StickyActionBar className={classes.ctaBar}>
          {primary}
          {secondary}
        </StickyActionBar>
      ) : (
        <div className={classes.ctaRow}>
          {primary}
          {secondary}
        </div>
      )}
    </div>
  );
}
