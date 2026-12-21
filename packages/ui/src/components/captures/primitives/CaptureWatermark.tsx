import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { ThemeScope } from "#@/theme/ThemeScope";

export interface CaptureWatermarkProps {
  userId: string | undefined;
  username: string | null | undefined;
  avatarUrl?: string;
}

/** Draft preview of the signature that will be burned into the photo. */
export function CaptureWatermark({
  userId,
  username,
  avatarUrl,
}: CaptureWatermarkProps) {
  if (!username) return null;

  return (
    <ThemeScope
      theme={"gamenode"}
      data-slot={"capture-watermark"}
      className={
        "from-media-scrim/60 pointer-events-none absolute inset-x-0 top-0 z-10 flex h-20 items-start justify-end bg-gradient-to-b to-transparent p-2.5"
      }
    >
      <span
        className={
          "text-media flex max-w-[60%] items-center gap-1.5 drop-shadow-md"
        }
      >
        <UserAvatar
          userId={userId}
          size={22}
          radius={"xl"}
          src={avatarUrl}
          name={username}
        />
        <span className={"min-w-0 truncate text-xs font-semibold"}>
          @{username}
        </span>
      </span>
    </ThemeScope>
  );
}
