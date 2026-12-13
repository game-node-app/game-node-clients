import { useTranslation } from "@repo/locales";
import { cn } from "#@/util";
import classes from "./IdentityBioField.module.css";

export interface IdentityBioFieldProps {
  id: string;
  value: string;
  onChange(value: string): void;
  /** Existing longer bios keep their length; new text is capped at the rule. */
  maxLength: number;
  /** The rule shown in the counter (120 unless an older bio is longer). */
  counterMax: number;
  disabled: boolean;
  compact: boolean;
}

/**
 * One-line profile line. The counter is part of the field so the measured 350px
 * column keeps its rhythm; text longer than the rule only survives untouched,
 * it is never cut by this input.
 */
export function IdentityBioField({
  id,
  value,
  onChange,
  maxLength,
  counterMax,
  disabled,
  compact,
}: IdentityBioFieldProps) {
  const { t } = useTranslation();
  const counterId = `${id}-counter`;
  const isOver = value.length > counterMax;

  return (
    <div className={classes.group}>
      <label htmlFor={id} className={classes.label}>
        {t(
          compact
            ? "onboarding.identity.bioLabelCompact"
            : "onboarding.identity.bioLabel",
        )}
      </label>

      <div className={classes.field}>
        <input
          id={id}
          className={classes.input}
          type="text"
          value={value}
          placeholder={t("onboarding.identity.bioPlaceholder")}
          maxLength={maxLength}
          disabled={disabled}
          enterKeyHint="done"
          aria-describedby={counterId}
          onChange={(event) => onChange(event.currentTarget.value)}
        />
        <span
          id={counterId}
          className={cn(classes.counter, isOver && classes.counterOver)}
        >
          {t("onboarding.identity.bioCounter", {
            count: value.length,
            max: counterMax,
          })}
        </span>
      </div>
    </div>
  );
}
