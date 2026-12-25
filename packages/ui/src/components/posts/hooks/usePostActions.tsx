import { useUserId } from "#@/components/auth/hooks/useUserId";
import { capturesKeys } from "#@/components/captures/hooks/captureQueryKeys";
import { removePostFromFeedQueries } from "#@/components/feed/hooks/feedCache";
import { ActionConfirm } from "#@/components/general/ActionConfirm";
import { ReportCreateFormModal } from "#@/components/report/modal/ReportCreateFormModal";
import { useContentTranslation } from "#@/components/translation/hooks/useContentTranslation";
import { createErrorNotification } from "#@/util";
import { useDisclosure } from "@mantine/hooks";
import { useTranslation } from "@repo/locales";
import {
  CreateReportRequestDto,
  type FeedPostDto,
  FindTranslationsRequestDto,
  PostsService,
} from "@repo/wrapper/server";
import { useMutation, useQueryClient } from "@tanstack/react-query";

/** Translation, dialogs (report, remove) and removal of a post. */
export function usePostActions(
  post: Pick<FeedPostDto, "id" | "content" | "profileUserId">,
) {
  const { t } = useTranslation();
  const userId = useUserId();
  const queryClient = useQueryClient();
  const [reportOpened, report] = useDisclosure();
  const [removeOpened, remove] = useDisclosure();
  const translation = useContentTranslation({
    sourceType: FindTranslationsRequestDto.sourceType.POST,
    sourceId: post.id,
    content: post.content,
    authorId: post.profileUserId,
  });

  const deletePostMutation = useMutation({
    mutationFn: () => PostsService.postsControllerDeleteV1(post.id),
    onError: createErrorNotification,
    onSuccess: () => {
      removePostFromFeedQueries(queryClient, post.id, userId ?? null);
      // Deleting a post releases its captures back into the feed.
      queryClient.invalidateQueries({ queryKey: ["feed"] });
      // The captures may have gone back to private.
      queryClient.invalidateQueries({ queryKey: capturesKeys.all });
    },
  });

  const dialogs = (
    <>
      <ReportCreateFormModal
        opened={reportOpened}
        onClose={report.close}
        sourceId={post.id}
        sourceType={CreateReportRequestDto.sourceType.POST}
      />
      <ActionConfirm
        onConfirm={() => deletePostMutation.mutate()}
        opened={removeOpened}
        onClose={remove.close}
        title={t("posts.titles.confirmRemove")}
        message={t("posts.messages.removeWarning")}
      />
    </>
  );

  return {
    translation,
    isOwnPost: userId === post.profileUserId,
    dialogs,
    openReport: report.open,
    openRemove: remove.open,
  };
}
