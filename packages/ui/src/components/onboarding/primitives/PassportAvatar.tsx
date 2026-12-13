import { useUserId } from "#@/components/auth/hooks/useUserId";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { useOnboarding } from "../context/OnboardingProvider";

export interface PassportAvatarProps {
  size?: number;
}

/** The viewer's avatar, or the one just chosen and still waiting for its upload. */
export function PassportAvatar({ size }: PassportAvatarProps) {
  const userId = useUserId();
  const { avatarPreviewUrl } = useOnboarding();

  if (avatarPreviewUrl) {
    return (
      <img
        alt=""
        src={avatarPreviewUrl}
        width={size}
        height={size}
        style={{ borderRadius: "9999px", objectFit: "cover" }}
      />
    );
  }

  return <UserAvatar userId={userId} radius="xl" size={size} />;
}
