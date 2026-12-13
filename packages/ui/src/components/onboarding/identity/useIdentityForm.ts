import { useMemo, useRef, useState, type RefObject } from "react";
import { useMutation } from "@tanstack/react-query";
import { useI18nContext, useTranslation } from "@repo/locales";
import {
  ProfileService,
  type UpdateProfileDto,
  UpdateProfileImageDto,
} from "@repo/wrapper/server";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { useUserProfile } from "#@/components/profile/hooks/useUserProfile";
import { getUsernameCooldownEnd } from "#@/components/profile/util/usernameCooldown";
import { createErrorNotification, getErrorMessage } from "#@/util";
import { useOnboarding } from "../context/OnboardingProvider";
import { ONBOARDING_BIO_MAX_LENGTH } from "../constants";
import { useSlugAvailability } from "../hooks/useSlugAvailability";
import { getUsernameServerErrorKey, planIdentitySave } from "./save";
import {
  canSubmitIdentityUsername,
  resolveIdentityUsernameStatus,
  type IdentityUsernameStatus,
} from "./username";

export interface IdentityFieldError {
  field: "username";
  message: string;
}

export interface UseIdentityFormOptions {
  /** Preset avatar waiting to be uploaded with Continue. */
  avatarFile: File | null;
  /** Runs after a successful save, before the flow advances. */
  onSaved?: () => void;
}

export interface UseIdentityFormResult {
  username: string;
  setUsername(value: string): void;
  bio: string;
  setBio(value: string): void;
  bioMaxLength: number;
  usernameStatus: IdentityUsernameStatus;
  usernameInputRef: RefObject<HTMLInputElement | null>;
  isUsernameReadOnly: boolean;
  cooldownLabel: string | null;
  usernameError: string | null;
  canContinue: boolean;
  isSaving: boolean;
  submit(): void;
}

/**
 * State and writes of the identity step. Every keystroke reaches the shared
 * profile preview, so the passport updates live; Continue only sends what
 * changed, and a username rejected with 400 is reported on the field itself.
 */
export function useIdentityForm({
  avatarFile,
  onSaved,
}: UseIdentityFormOptions): UseIdentityFormResult {
  const { t } = useTranslation();
  const { language } = useI18nContext();
  const { next, profilePreview, setProfilePreview } = useOnboarding();
  const userId = useUserId();
  const profileQuery = useUserProfile(userId);
  const profile = profileQuery.data;

  // Typed values live here and in the shared draft; the field otherwise shows
  // the provider's live value (draft, else the profile once it loads), so no
  // effect has to copy the profile into local state.
  const [usernameDraft, setUsernameDraft] = useState<string | null>(null);
  const [bioDraft, setBioDraft] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<IdentityFieldError | null>(null);
  const usernameInputRef = useRef<HTMLInputElement | null>(null);

  const username = usernameDraft ?? profilePreview.username;
  const bio = bioDraft ?? profilePreview.bio;

  const setUsername = (value: string) => {
    setUsernameDraft(value);
    setProfilePreview({ username: value });
    setFieldError(null);
  };

  const setBio = (value: string) => {
    setBioDraft(value);
    setProfilePreview({ bio: value });
  };

  const cooldownEnd = getUsernameCooldownEnd(profile);
  const isUsernameReadOnly = cooldownEnd != null;
  const cooldownLabel = cooldownEnd
    ? t("onboarding.identity.usernameCooldownUntil", {
        date: new Intl.DateTimeFormat(language, {
          day: "numeric",
          month: "long",
          year: "numeric",
        }).format(cooldownEnd),
      })
    : null;

  // A locked username is not checked: nothing can change it in this flow. The
  // comparison still uses the real name, so the field resolves to "own".
  const availability = useSlugAvailability(isUsernameReadOnly ? "" : username);

  const usernameStatus = useMemo(
    () =>
      resolveIdentityUsernameStatus({
        typed: username,
        currentUsername: profile?.username ?? "",
        availability: availability.availability,
        isChecking: availability.isChecking,
        isError: availability.isError,
      }),
    [
      username,
      profile?.username,
      availability.availability,
      availability.isChecking,
      availability.isError,
    ],
  );

  const isProfileReady = profile !== undefined;
  const initialUsername = profile?.username ?? "";
  const initialBio = profile?.bio ?? "";
  const bioMaxLength = Math.max(ONBOARDING_BIO_MAX_LENGTH, initialBio.length);

  const save = useMutation({
    mutationFn: async () => {
      const plan = planIdentitySave({
        initialUsername,
        username,
        initialBio,
        bio,
        hasPendingAvatar: avatarFile !== null,
      });

      if (plan.username !== undefined || plan.bio !== undefined) {
        const dto: UpdateProfileDto = {};

        if (plan.username !== undefined) dto.username = plan.username;
        if (plan.bio !== undefined) dto.bio = plan.bio;

        await ProfileService.profileControllerUpdateV1(dto);
      }

      if (plan.uploadAvatar) {
        if (!avatarFile) throw new Error(t("onboarding.errors.generic"));

        await ProfileService.profileControllerUpdateImageV1({
          file: avatarFile,
          type: UpdateProfileImageDto.type.AVATAR,
        });
      }

      return plan;
    },
    onSuccess: () => {
      profileQuery.invalidate();
      onSaved?.();
      next();
    },
    onError: (error) => {
      const key = getUsernameServerErrorKey(getErrorMessage(error));

      if (key) {
        setFieldError({ field: "username", message: t(key) });
        usernameInputRef.current?.focus();
        return;
      }

      // The server's own message, like every other mutation of the app.
      createErrorNotification(
        error instanceof Error ? error : new Error(String(error)),
      );
    },
  });

  const canContinue =
    isProfileReady &&
    !save.isPending &&
    (isUsernameReadOnly || canSubmitIdentityUsername(usernameStatus));

  return {
    username,
    setUsername,
    bio,
    setBio,
    bioMaxLength,
    usernameStatus,
    usernameInputRef,
    isUsernameReadOnly,
    cooldownLabel,
    usernameError: fieldError?.message ?? null,
    canContinue,
    isSaving: save.isPending,
    submit: () => {
      if (!canContinue) return;

      save.mutate();
    },
  };
}
