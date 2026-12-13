import type { ReactNode } from "react";
import { Button, Loader } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { IconUpload } from "@tabler/icons-react";
import { cn } from "#@/util";
import type { AvatarPreset, AvatarPresetId } from "./presetAvatar";
import classes from "./IdentityAvatarStudio.module.css";

export interface IdentityAvatarStudioProps {
  /** The saved avatar element, already sized by its wrapper. */
  avatar: ReactNode;
  /** Preview of the preset waiting for Continue. */
  previewUrl: string | null;
  presets: AvatarPreset[];
  selectedId: AvatarPresetId | null;
  isPreparing: boolean;
  compact: boolean;
  disabled: boolean;
  onUpload(): void;
  onSelectPreset(id: AvatarPresetId): void;
}

/**
 * Avatar section of the identity step: the current (or chosen) face, the
 * uploader entry point and the ready-made avatars. On
 * compact the whole identity row is the upload button, like the mobile frame.
 */
export function IdentityAvatarStudio({
  avatar,
  previewUrl,
  presets,
  selectedId,
  isPreparing,
  compact,
  disabled,
  onUpload,
  onSelectPreset,
}: IdentityAvatarStudioProps) {
  const { t } = useTranslation();
  const titleId = "onboarding-avatar-title";

  const face = (
    <span className={classes.avatar} aria-busy={isPreparing || undefined}>
      {previewUrl ? (
        <img
          alt=""
          className={classes.avatarImage}
          src={previewUrl}
          draggable={false}
        />
      ) : (
        avatar
      )}
      {isPreparing ? (
        <span className={classes.avatarBusy}>
          <Loader size={18} color="gray" />
        </span>
      ) : null}
    </span>
  );

  const copy = (
    <span className={classes.text}>
      <span id={titleId} className={classes.title}>
        {t("onboarding.identity.avatarTitle")}
      </span>
      <span className={classes.help}>
        {t(
          compact
            ? "onboarding.identity.avatarHelpCompact"
            : "onboarding.identity.avatarHelp",
        )}
      </span>
    </span>
  );

  return (
    <section className={classes.card} aria-labelledby={titleId}>
      {compact ? (
        <button
          type="button"
          className={classes.rowButton}
          aria-label={t("onboarding.identity.avatarUploadTitle")}
          disabled={disabled}
          onClick={onUpload}
        >
          {face}
          {copy}
        </button>
      ) : (
        <div className={classes.row}>
          {face}
          {copy}
          <Button
            variant="default"
            size="sm"
            radius="md"
            leftSection={<IconUpload size={14} aria-hidden="true" />}
            disabled={disabled}
            onClick={onUpload}
          >
            {t("onboarding.identity.avatarSend")}
          </Button>
        </div>
      )}

      {presets.length > 0 ? (
        <div className={classes.presetsRow}>
          {!compact ? (
            <span className={classes.presetsLabel}>
              {t("onboarding.identity.avatarPresetsLabel")}
            </span>
          ) : null}
          <ul className={classes.presets}>
            {presets.map((preset) => {
              const selected = preset.id === selectedId;

              return (
                <li key={preset.id}>
                  <button
                    type="button"
                    className={cn(
                      classes.preset,
                      selected && classes.presetSelected,
                    )}
                    aria-pressed={selected}
                    aria-label={t(
                      `onboarding.identity.avatarPreset.${preset.id}`,
                    )}
                    disabled={disabled}
                    onClick={() => onSelectPreset(preset.id)}
                  >
                    <img
                      alt=""
                      className={classes.presetImage}
                      src={preset.url}
                      draggable={false}
                    />
                  </button>
                </li>
              );
            })}
          </ul>
          <span className={classes.preparing} role="status" aria-live="polite">
            {isPreparing ? t("onboarding.identity.avatarPreparing") : ""}
          </span>
        </div>
      ) : null}
    </section>
  );
}
