import type { ReactNode } from "react";
import { useTranslation } from "@repo/locales";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";

export interface ComposerAuthorRowProps {
  userId?: string | null;
  username?: string;
  /** Hidden on narrow screens, where the game button needs the space. */
  showDraftBadge?: boolean;
  /** The game button. */
  children?: ReactNode;
}

/** Author line shared by the post and the capture composers. */
export function ComposerAuthorRow({
  userId,
  username,
  showDraftBadge = false,
  children,
}: ComposerAuthorRowProps) {
  const { t } = useTranslation();
  return (
    <div className={"flex items-center gap-3"} data-slot={"composer-author"}>
      <UserAvatar
        userId={userId ?? undefined}
        size={40}
        radius={"xl"}
        name={username}
      />
      <div className={"min-w-0 flex-1"}>
        <p
          className={
            "text-foreground m-0 truncate text-sm font-semibold leading-[18px]"
          }
        >
          {username}
          <span className={"text-dimmed font-normal"}>
            {" · "}
            {t("captures.upload.draftNow")}
          </span>
        </p>
        {children}
      </div>
      {showDraftBadge && (
        <span
          className={
            "border-line bg-paper-2 text-muted shrink-0 rounded-full border px-2 py-0.5 text-xs font-medium"
          }
        >
          {t("captures.upload.draftBadge")}
        </span>
      )}
    </div>
  );
}
