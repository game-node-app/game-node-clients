import { IconMessages } from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import { PostListView } from "#@/components/feed/view/PostListView";
import { ListEmptyState } from "#@/components/general/ListEmptyState";
import { useOnMobile } from "#@/components/general/hooks/useOnMobile";

/** The posts tab of a profile. */
export function ProfilePostsView({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const layout = useOnMobile() ? "mobile" : "web";
  return (
    <div className={"mx-auto w-full max-w-[630px]"}>
      <PostListView
        profileUserId={userId}
        layout={layout}
        empty={
          <ListEmptyState
            icon={<IconMessages size={28} stroke={1.5} aria-hidden />}
            title={t("posts.empty.title")}
          />
        }
      />
    </div>
  );
}
