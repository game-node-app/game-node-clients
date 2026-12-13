import { useCallback, useEffect, useState } from "react";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "@repo/locales";
import {
  createPresetAvatarFile,
  getAvatarPresets,
  type AvatarPreset,
  type AvatarPresetId,
} from "./presetAvatar";

export interface UseAvatarPresetResult {
  presets: AvatarPreset[];
  /** Uploadable avatar of the chosen preset, once it is ready. */
  file: File | null;
  previewUrl: string | null;
  selectedId: AvatarPresetId | null;
  isPreparing: boolean;
  /** Chooses a preset; choosing the current one again drops the choice. */
  selectPreset(id: AvatarPresetId): void;
  clear(): void;
}

/**
 * Ready-made avatars for a username. The chosen one is rendered on the device
 * and held until Continue uploads it, so choosing a preset is one write. An
 * initial follows the username: typing another name renders it again.
 */
export function useAvatarPreset(username: string): UseAvatarPresetResult {
  const { t } = useTranslation();
  const [selectedId, setSelectedId] = useState<AvatarPresetId | null>(null);
  const [rendered, setRendered] = useState<{ url: string; file: File } | null>(
    null,
  );

  const presets = getAvatarPresets(username);
  const previewUrl =
    presets.find((preset) => preset.id === selectedId)?.url ?? null;
  const file = rendered && rendered.url === previewUrl ? rendered.file : null;

  useEffect(() => {
    if (!previewUrl) return;

    let active = true;

    createPresetAvatarFile(previewUrl)
      .then((nextFile) => {
        if (active) setRendered({ url: previewUrl, file: nextFile });
      })
      .catch((error: unknown) => {
        console.error(error);

        if (!active) return;

        setSelectedId(null);
        notifications.show({
          color: "red",
          message: t("onboarding.errors.generic"),
        });
      });

    return () => {
      active = false;
    };
  }, [previewUrl, t]);

  const clear = useCallback(() => setSelectedId(null), []);

  const selectPreset = useCallback((id: AvatarPresetId) => {
    setSelectedId((current) => (current === id ? null : id));
  }, []);

  return {
    presets,
    file,
    previewUrl,
    selectedId,
    isPreparing: previewUrl !== null && file === null,
    selectPreset,
    clear,
  };
}
