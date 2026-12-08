import { GameSearchSelectModal, PostImageLightboxContext } from "#@/components";
import { usePostEditor } from "#@/components/posts/editor/usePostEditor";
import {
  ActionIcon,
  Button,
  FileButton,
  Group,
  LoadingOverlay,
  Stack,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { RichTextEditor, RichTextEditorContentProps } from "@mantine/tiptap";
import { useTranslation } from "@repo/locales";
import { IconPhoto, IconPlus } from "@tabler/icons-react";
import { useState } from "react";

interface GamePostEditorProps {
  /**
   * If provided, game select modal will be skipped and post will be added with this game as target.
   */
  gameId?: number;
  editorProps?: RichTextEditorContentProps;
  onPublish?: () => void;
  /**
   * If the editor should initially be hidden, and a button should be shown to enable it.
   */
  withEnableButton?: boolean;
  /**
   * Controls whether the editor is shown (only meaningful with `withEnableButton`), so a parent
   * can open it from somewhere else (e.g. an empty state). Pair with `onEnabledChange`.
   */
  enabled?: boolean;
  onEnabledChange?: (enabled: boolean) => void;
}

const GamePostEditor = (props: GamePostEditorProps) => {
  const { t } = useTranslation();
  const [internalEnabled, editorEnabledUtils] = useDisclosure(
    props.withEnableButton == undefined || !props.withEnableButton,
  );
  const editorEnabled = props.enabled ?? internalEnabled;

  const {
    editor,
    selectedGameId,
    setSelectedGameId,
    uploadImageMutation,
    publishPostMutation,
  } = usePostEditor({
    gameId: props.gameId,
    onPublish: props.onPublish,
  });

  const [showActions, setShowActions] = useState(false);

  const [gameSelectModalOpened, gameSelectModalUtils] = useDisclosure();

  if (!editorEnabled) {
    return (
      <Button
        variant={"light"}
        radius={"xl"}
        size={"md"}
        fullWidth
        rightSection={<IconPlus size={18} />}
        onClick={() => {
          editorEnabledUtils.open();
          props.onEnabledChange?.(true);
        }}
      >
        {t("actions.create")}
      </Button>
    );
  }

  return (
    <PostImageLightboxContext>
      <Stack>
        <GameSearchSelectModal
          onSelected={(gameId) => {
            setSelectedGameId(gameId);
            gameSelectModalUtils.close();
            publishPostMutation.mutate();
          }}
          opened={gameSelectModalOpened}
          onClose={gameSelectModalUtils.close}
        />
        <RichTextEditor
          editor={editor}
          onClick={() => {
            setShowActions(true);
          }}
        >
          <RichTextEditor.Toolbar sticky stickyOffset={0}>
            <RichTextEditor.ControlsGroup>
              <RichTextEditor.Bold />
              <RichTextEditor.Italic />
              <RichTextEditor.Underline />
              <RichTextEditor.Strikethrough />
            </RichTextEditor.ControlsGroup>

            <RichTextEditor.ControlsGroup>
              <RichTextEditor.Link />
              <RichTextEditor.Unlink />
            </RichTextEditor.ControlsGroup>
          </RichTextEditor.Toolbar>

          <RichTextEditor.Content
            w={"100%"}
            h={"100%"}
            mih={{
              base: "30vh",
              lg: "25vh",
            }}
            {...props.editorProps}
          />

          <LoadingOverlay
            visible={
              uploadImageMutation.isPending || publishPostMutation.isPending
            }
            zIndex={1000}
            overlayProps={{ radius: "sm", blur: 1 }}
          />
        </RichTextEditor>
        {showActions && (
          <Group className={"justify-between"}>
            <FileButton
              accept="image/png,image/jpeg,image/gif"
              multiple
              onChange={(payload) => {
                for (const file of payload) {
                  uploadImageMutation.mutate(file);
                }
              }}
            >
              {(props) => (
                <ActionIcon {...props} variant={"default"} size={"lg"}>
                  <IconPhoto />
                </ActionIcon>
              )}
            </FileButton>
            <Button
              className={"ms-auto"}
              type={"button"}
              onClick={() => {
                if (selectedGameId == undefined) {
                  gameSelectModalUtils.open();
                  return;
                }

                publishPostMutation.mutate();
              }}
            >
              {t("actions.submit")}
            </Button>
          </Group>
        )}
      </Stack>
    </PostImageLightboxContext>
  );
};

export { GamePostEditor };
