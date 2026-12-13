import type { RefObject } from "react";
import { Loader } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import {
  IconAlertTriangle,
  IconCircleCheck,
  IconCircleX,
  IconInfoCircle,
} from "@tabler/icons-react";
import { cn } from "#@/util";
import {
  ONBOARDING_USERNAME_MAX_LENGTH,
  ONBOARDING_USERNAME_MIN_LENGTH,
} from "../hooks/useSlugAvailability";
import {
  isGeneratedUsernamePlaceholder,
  type IdentityUsernameState,
  type IdentityUsernameStatus,
} from "./username";
import classes from "./IdentityUsernameField.module.css";

export interface IdentityUsernameFieldProps {
  id: string;
  value: string;
  onChange(value: string): void;
  inputRef: RefObject<HTMLInputElement | null>;
  status: IdentityUsernameStatus;
  readOnly: boolean;
  disabled: boolean;
  /** Server answer shown under the field, translated by the caller. */
  errorMessage: string | null;
  /** Why the field is locked, when the cooldown is running. */
  cooldownLabel: string | null;
}

type UsernameStateLabelKey =
  | "onboarding.identity.usernameChecking"
  | "onboarding.identity.usernameAvailable"
  | "onboarding.identity.usernameTaken"
  | "onboarding.identity.usernameReserved"
  | "onboarding.identity.usernameInvalid"
  | "onboarding.identity.usernameOwn"
  | "onboarding.errors.usernameCheckFailed";

const STATE_LABEL_KEYS: Record<
  Exclude<IdentityUsernameState, "idle">,
  UsernameStateLabelKey
> = {
  checking: "onboarding.identity.usernameChecking",
  available: "onboarding.identity.usernameAvailable",
  taken: "onboarding.identity.usernameTaken",
  reserved: "onboarding.identity.usernameReserved",
  invalid: "onboarding.identity.usernameInvalid",
  own: "onboarding.identity.usernameOwn",
  error: "onboarding.errors.usernameCheckFailed",
};

const INVALID_STATES: IdentityUsernameState[] = [
  "taken",
  "reserved",
  "invalid",
];

/**
 * Username field of the identity step: the fixed `gamenode.app/` prefix, the
 * live availability badge and the normalised address when it differs from what
 * was typed. Generated sign-up names are selected on focus so the first
 * keystroke replaces them.
 */
export function IdentityUsernameField({
  id,
  value,
  onChange,
  inputRef,
  status,
  readOnly,
  disabled,
  errorMessage,
  cooldownLabel,
}: IdentityUsernameFieldProps) {
  const { t } = useTranslation();
  const state = status.state;
  const hasBadge = state !== "idle" && state !== "own";
  const invalid = INVALID_STATES.includes(state) || !!errorMessage;
  const helperId = `${id}-help`;

  const helper = (() => {
    if (errorMessage) return errorMessage;
    if (cooldownLabel) return cooldownLabel;
    if (state === "own") return t("onboarding.identity.usernameOwn");
    if (state === "invalid") {
      return t(
        value.trim().length > ONBOARDING_USERNAME_MAX_LENGTH
          ? "onboarding.identity.usernameMaxLength"
          : "onboarding.identity.usernameMinLength",
        {
          min: ONBOARDING_USERNAME_MIN_LENGTH,
          max: ONBOARDING_USERNAME_MAX_LENGTH,
        },
      );
    }
    if (state === "error") return t("onboarding.errors.usernameCheckFailed");
    if (state === "available" && status.slug) {
      return t("onboarding.identity.slugAddress", {
        url: `${t("onboarding.common.usernamePrefix")}${status.slug}`,
      });
    }
    return null;
  })();

  const liveText =
    state === "idle"
      ? ""
      : [
          t(STATE_LABEL_KEYS[state]),
          state === "available" && status.slug
            ? t("onboarding.identity.slugAddress", {
                url: `${t("onboarding.common.usernamePrefix")}${status.slug}`,
              })
            : null,
        ]
          .filter(Boolean)
          .join(". ");

  return (
    <div className={classes.group}>
      <label htmlFor={id} className={classes.label}>
        {t("onboarding.identity.usernameLabel")}
      </label>

      <div
        className={cn(
          classes.field,
          state === "available" && classes.fieldAvailable,
          invalid && classes.fieldInvalid,
          readOnly && classes.fieldReadOnly,
        )}
      >
        <span className={classes.prefix} aria-hidden="true">
          {t("onboarding.common.usernamePrefix")}
        </span>
        <input
          id={id}
          ref={inputRef}
          className={classes.input}
          type="text"
          value={value}
          placeholder={t("onboarding.identity.usernamePlaceholder")}
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="done"
          maxLength={Math.max(ONBOARDING_USERNAME_MAX_LENGTH, value.length)}
          readOnly={readOnly}
          disabled={disabled}
          aria-invalid={invalid || undefined}
          aria-describedby={helper ? helperId : undefined}
          onChange={(event) => onChange(event.currentTarget.value)}
          onFocus={(event) => {
            if (isGeneratedUsernamePlaceholder(value)) {
              event.currentTarget.select();
            }
          }}
        />

        {hasBadge ? (
          <span
            aria-hidden="true"
            className={cn(
              classes.badge,
              state === "available" && classes.badgeAvailable,
              invalid && classes.badgeInvalid,
            )}
          >
            {state === "checking" ? (
              <Loader size={12} color="gray" />
            ) : state === "available" ? (
              <IconCircleCheck size={12} />
            ) : state === "taken" ? (
              <IconCircleX size={12} />
            ) : state === "error" ? (
              <IconAlertTriangle size={12} />
            ) : (
              <IconInfoCircle size={12} />
            )}
            {t(STATE_LABEL_KEYS[state])}
          </span>
        ) : null}
      </div>

      {helper ? (
        <p
          id={helperId}
          className={cn(
            classes.helper,
            !!errorMessage && classes.helperError,
            invalid && !errorMessage && classes.helperError,
          )}
        >
          {helper}
        </p>
      ) : null}

      <span className={classes.srOnly} role="status" aria-live="polite">
        {liveText}
      </span>
    </div>
  );
}
