import { useInfinitePostsFeed } from "#@/components/posts/hooks/useInfinitePostsFeed";
import { createErrorNotification, getS3StoredUpload } from "#@/util";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "@repo/locales";
import { PostsService } from "@repo/wrapper/server";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { Extensions } from "@tiptap/core";
import { useEditor } from "@tiptap/react";
import { useState } from "react";
import {
  POST_EDITOR_EXTENSIONS,
  POST_EDITOR_PUBLISH_MUTATION_KEY,
} from "./constants";

export interface UsePostEditorOptions {
  /**
   * If provided, the post is published with this game as target.
   */
  gameId?: number;
  onPublish?: () => void;
  /**
   * Replaces the default editor extensions, e.g. to use a different
   * placeholder. `POST_EDITOR_EXTENSIONS` is used when omitted.
   */
  extensions?: Extensions;
}

/**
 * Editor, image upload and publish mutation shared by every post composer
 * (the feed editor and the game discussion composer). Keeping them in one
 * hook means both use the same endpoints, cache invalidation and error
 * notifications.
 */
export function usePostEditor({
  gameId,
  onPublish,
  extensions = POST_EDITOR_EXTENSIONS,
}: UsePostEditorOptions) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const [content, setContent] = useState("");
  const [selectedGameId, setSelectedGameId] = useState<number | undefined>(
    gameId,
  );

  const editor = useEditor({
    immediatelyRender: false,
    extensions,
    onDrop: async (event) => {
      event.preventDefault();
      const files = event.dataTransfer?.files;

      if (!files) {
        return;
      }

      for (const file of files) {
        if (file.type.includes("image")) {
          uploadImageMutation.mutate(file);
        }
      }
    },
    onPaste: async (event) => {
      const items = event.clipboardData?.items;
      if (!items) return;

      for (const item of items) {
        if (item.type.includes("image")) {
          event.preventDefault();
          const file = item.getAsFile();
          if (file) {
            uploadImageMutation.mutate(file);
          }
        }
      }
    },
    onUpdate: ({ editor }) => {
      setContent(editor.getHTML());
    },
  });

  const postsFeedQuery = useInfinitePostsFeed({});

  const resetEditor = () => {
    editor?.commands.clearContent();
  };

  const uploadImageMutation = useMutation({
    gcTime: 0,
    retry: 2,
    mutationFn: async (file: File) => {
      const response = await PostsService.postsControllerUploadPostImageV1({
        file: file,
      });

      const { filename } = response;

      // Insert the image at the current cursor position
      editor
        ?.chain()
        .focus()
        .setImage({
          src: getS3StoredUpload(filename),
          alt: "User provided image",
        })
        .createParagraphNear()
        .run();

      return response;
    },
    onError: createErrorNotification,
  });

  const publishPostMutation = useMutation({
    mutationKey: POST_EDITOR_PUBLISH_MUTATION_KEY,
    mutationFn: async () => {
      if (selectedGameId == undefined) {
        throw new Error("An associated game must be set.");
      }

      return PostsService.postsControllerCreateV1({
        gameId: selectedGameId,
        content,
      });
    },
    onSuccess: () => {
      notifications.show({
        color: "green",
        message: t("posts.messages.published"),
      });
      postsFeedQuery.invalidate();
      onPublish?.();
      resetEditor();
    },
    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: ["posts"],
      });
    },
    onError: createErrorNotification,
  });

  return {
    editor,
    content,
    selectedGameId,
    setSelectedGameId,
    uploadImageMutation,
    publishPostMutation,
    resetEditor,
  };
}
