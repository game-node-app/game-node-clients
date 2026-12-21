import { Switch } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { authClient } from "#@/components/auth/authClient";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { useUserProfile } from "#@/components/profile/hooks/useUserProfile";

export interface CaptureSignatureSwitchProps {
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}

/** Opt-in row of the upload modals: stamp the author's @ into the photo. */
export function CaptureSignatureSwitch({
  checked,
  disabled,
  onChange,
}: CaptureSignatureSwitchProps) {
  const { t } = useTranslation();
  const profile = useUserProfile(useUserId());
  const session = authClient.useSession();
  const username = profile.data?.username || session.data?.user.name;

  return (
    <div className={"mt-3 flex items-center justify-between gap-3"}>
      <div className={"min-w-0"}>
        <p className={"text-foreground m-0 text-sm font-semibold"}>
          {t("captures.upload.signature")}
        </p>
        <p className={"text-muted m-0 mt-0.5 text-xs"}>
          {t("captures.upload.signatureDescription")}
        </p>
      </div>
      <Switch
        checked={checked}
        disabled={disabled || !username}
        aria-label={t("captures.upload.signature")}
        onChange={(event) => onChange(event.currentTarget.checked)}
      />
    </div>
  );
}
