import { useEffect, useState, type FormEvent } from "react";
import { Button, Text, Title } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { IconArrowRight } from "@tabler/icons-react";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { ProfileEditAvatarUploader } from "#@/components/profile/edit/ProfileEditAvatarUploader";
import { cn } from "#@/util";
import { Modal } from "#@/util/modal";
import { useOnboarding } from "../context/OnboardingProvider";
import { StickyActionBar } from "../primitives/StickyActionBar";
import { useAvatarPreset } from "../identity/useAvatarPreset";
import { useIdentityForm } from "../identity/useIdentityForm";
import { IdentityAvatarStudio } from "../identity/IdentityAvatarStudio";
import { IdentityBioField } from "../identity/IdentityBioField";
import { IdentityUsernameField } from "../identity/IdentityUsernameField";
import classes from "../identity/IdentityStep.module.css";

/**
 * First counted step: the name the community will find, the short profile line
 * and the face of the profile. The passport beside it follows every keystroke;
 * Continue saves only the fields that changed.
 */
export function IdentityStep() {
  const { t } = useTranslation();
  const { isCompact, next, profilePreview, setAvatarPreviewUrl } =
    useOnboarding();
  const userId = useUserId();
  const [uploadOpened, setUploadOpened] = useState(false);

  const avatar = useAvatarPreset(profilePreview.username);
  const { previewUrl } = avatar;

  // The passport beside (or above) the form shows the chosen face right away.
  useEffect(() => {
    setAvatarPreviewUrl(previewUrl);

    return () => setAvatarPreviewUrl(null);
  }, [previewUrl, setAvatarPreviewUrl]);

  const form = useIdentityForm({
    avatarFile: avatar.file,
    onSaved: avatar.clear,
  });

  const canContinue = form.canContinue && !avatar.isPreparing;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    form.submit();
  };

  const primary = (
    <Button
      type="submit"
      color="brand"
      radius="md"
      size="md"
      h={isCompact ? 48 : 44}
      loading={form.isSaving}
      disabled={!canContinue}
      rightSection={<IconArrowRight size={16} aria-hidden="true" />}
    >
      {t("onboarding.common.continue")}
    </Button>
  );

  const fields = (
    <>
      <IdentityUsernameField
        id="onboarding-username"
        value={form.username}
        onChange={form.setUsername}
        inputRef={form.usernameInputRef}
        status={form.usernameStatus}
        readOnly={form.isUsernameReadOnly}
        disabled={form.isSaving}
        errorMessage={form.usernameError}
        cooldownLabel={form.cooldownLabel}
      />

      <IdentityBioField
        id="onboarding-bio"
        value={form.bio}
        onChange={form.setBio}
        maxLength={form.bioMaxLength}
        counterMax={form.bioMaxLength}
        disabled={form.isSaving}
        compact={isCompact}
      />
    </>
  );

  const studio = (
    <IdentityAvatarStudio
      avatar={<UserAvatar userId={userId} radius="xl" />}
      previewUrl={previewUrl}
      presets={avatar.presets}
      selectedId={avatar.selectedId}
      isPreparing={avatar.isPreparing}
      compact={isCompact}
      disabled={form.isSaving}
      onUpload={() => {
        // Picking a photo replaces any preset still waiting to be uploaded.
        avatar.clear();
        setUploadOpened(true);
      }}
      onSelectPreset={avatar.selectPreset}
    />
  );

  return (
    <>
      <form
        className={cn(classes.step, isCompact ? classes.compact : classes.wide)}
        onSubmit={handleSubmit}
        noValidate
      >
        <header className={classes.header}>
          <Title order={1} className={classes.title}>
            {t("onboarding.identity.title")}
          </Title>
          {!isCompact ? (
            <Text component="p" className={classes.description}>
              {t("onboarding.identity.description")}
            </Text>
          ) : null}
        </header>

        {isCompact ? (
          <>
            {studio}
            {fields}
          </>
        ) : (
          <>
            {fields}
            {studio}
          </>
        )}

        {isCompact ? (
          <StickyActionBar className={classes.bar}>{primary}</StickyActionBar>
        ) : (
          <div className={classes.ctas}>
            {primary}
            <button type="button" className={classes.skipStep} onClick={next}>
              {t("onboarding.common.skipStep")}
            </button>
          </div>
        )}
      </form>

      <Modal
        opened={uploadOpened}
        onClose={() => setUploadOpened(false)}
        title={t("onboarding.identity.avatarUploadTitle")}
        size="lg"
        centered
      >
        <ProfileEditAvatarUploader onClose={() => setUploadOpened(false)} />
      </Modal>
    </>
  );
}
