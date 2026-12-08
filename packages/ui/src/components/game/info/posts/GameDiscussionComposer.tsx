import { useUserId } from "#@/components/auth/hooks/useUserId";
import { GameSearchSelectModal } from "#@/components/game/search/modal/GameSearchSelectModal";
import { DEFAULT_GAME_INFO_VIEW_DTO } from "#@/components/game/info/GameInfoView";
import { useGame } from "#@/components/game/hooks/useGame";
import { UserAvatar } from "#@/components/general/avatar/UserAvatar";
import { useOnMobile } from "#@/components/general/hooks/useOnMobile";
import { PostImageLightboxContext } from "#@/components/posts/editor/image/PostImageLightboxContext";
import { createPostEditorExtensions } from "#@/components/posts/editor/constants";
import { usePostEditor } from "#@/components/posts/editor/usePostEditor";
import { useDisclosure } from "@mantine/hooks";
import { FileButton, Group, LoadingOverlay } from "@mantine/core";
import { RichTextEditor } from "@mantine/tiptap";
import { useEditorState } from "@tiptap/react";
import { useTranslation } from "@repo/locales";
import { useState } from "react";
import { IconPlus } from "@tabler/icons-react";
import classes from "./GameDiscussion.module.css";

interface Props {
  gameId: number;
}

interface ToolbarButtonProps {
  label: string;
  ariaLabel: string;
  active?: boolean;
  onClick: () => void;
}

/**
 * Text control of the composer toolbar (Figma uses "B, I, U, S" labels
 * instead of the editor's icon controls).
 */
const ToolbarButton = ({
  label,
  ariaLabel,
  active,
  onClick,
}: ToolbarButtonProps) => (
  <button
    type="button"
    className={classes.toolbarButton}
    aria-label={ariaLabel}
    title={ariaLabel}
    aria-pressed={active}
    data-active={active ? "true" : undefined}
    // Keep the editor selection while the command runs.
    onMouseDown={(event) => event.preventDefault()}
    onClick={onClick}
  >
    {label}
  </button>
);

/**
 * "Nova postagem" composer of the discussion tab. Always expanded on desktop;
 * on mobile it starts as the Figma's collapsed bar (avatar + placeholder pill +
 * "Criar") and expands to the same editor when the bar is tapped.
 */
const GameDiscussionComposer = ({ gameId }: Props) => {
  const { t } = useTranslation();
  const userId = useUserId();
  const onMobile = useOnMobile();
  const [expanded, setExpanded] = useState(false);
  const gameQuery = useGame(gameId, DEFAULT_GAME_INFO_VIEW_DTO);
  const gameName = gameQuery.data?.name;

  const showCollapsedBar = onMobile && !expanded;

  const {
    editor,
    selectedGameId,
    setSelectedGameId,
    uploadImageMutation,
    publishPostMutation,
  } = usePostEditor({
    gameId,
    onPublish: () => {
      if (onMobile) {
        setExpanded(false);
      }
    },
    extensions: createPostEditorExtensions(
      gameName
        ? t("game.page.discussion.editorPlaceholder", { game: gameName })
        : t("game.page.discussion.mobileEditorPlaceholder"),
    ),
  });

  const [gameSelectModalOpened, gameSelectModalUtils] = useDisclosure();

  const activeFormats = useEditorState({
    editor,
    selector: ({ editor: currentEditor }) => ({
      bold: currentEditor?.isActive("bold") ?? false,
      italic: currentEditor?.isActive("italic") ?? false,
      underline: currentEditor?.isActive("underline") ?? false,
      strike: currentEditor?.isActive("strike") ?? false,
    }),
  });

  if (!userId) {
    return null;
  }

  if (showCollapsedBar) {
    return (
      <div className={classes.collapsedBar} data-slot="discussion-composer">
        <UserAvatar userId={userId} size={32} />
        <button
          type="button"
          className={classes.collapsedField}
          onClick={() => setExpanded(true)}
          data-testid="discussion-composer-open"
        >
          {t("game.page.discussion.mobileEditorPlaceholder")}
        </button>
        <button
          type="button"
          className={classes.collapsedCreate}
          onClick={() => setExpanded(true)}
        >
          {t("actions.create")}
        </button>
      </div>
    );
  }

  return (
    <PostImageLightboxContext>
      <section
        className="flex w-full flex-col gap-3 overflow-clip rounded-xl bg-paper-7 p-4 lg:rounded-2xl lg:p-6"
        data-slot="discussion-composer"
      >
        <GameSearchSelectModal
          onSelected={(selectedGameId) => {
            setSelectedGameId(selectedGameId);
            gameSelectModalUtils.close();
            publishPostMutation.mutate();
          }}
          opened={gameSelectModalOpened}
          onClose={gameSelectModalUtils.close}
        />
        <h2 className="m-0 text-[16px] leading-snug font-semibold text-foreground">
          {t("posts.titles.create")}
        </h2>
        <RichTextEditor
          editor={editor}
          className={classes.editorRoot}
          classNames={{
            toolbar: classes.editorToolbar,
            content: classes.editorContent,
          }}
        >
          <RichTextEditor.Toolbar>
            <ToolbarButton
              label={t("game.page.discussion.toolbar.bold")}
              ariaLabel={t("game.page.discussion.toolbar.boldLabel")}
              active={activeFormats?.bold}
              onClick={() => editor?.chain().focus().toggleBold().run()}
            />
            <ToolbarButton
              label={t("game.page.discussion.toolbar.italic")}
              ariaLabel={t("game.page.discussion.toolbar.italicLabel")}
              active={activeFormats?.italic}
              onClick={() => editor?.chain().focus().toggleItalic().run()}
            />
            <ToolbarButton
              label={t("game.page.discussion.toolbar.underline")}
              ariaLabel={t("game.page.discussion.toolbar.underlineLabel")}
              active={activeFormats?.underline}
              onClick={() => editor?.chain().focus().toggleUnderline().run()}
            />
            <ToolbarButton
              label={t("game.page.discussion.toolbar.strike")}
              ariaLabel={t("game.page.discussion.toolbar.strikeLabel")}
              active={activeFormats?.strike}
              onClick={() => editor?.chain().focus().toggleStrike().run()}
            />
            <span className={classes.toolbarDivider} />
            {/*
              Figma draws the link control as a text label: Mantine's link
              control keeps its URL popover but is overlaid on the label.
            */}
            <span
              className={classes.linkControl}
              data-label={t("game.page.discussion.toolbar.link")}
            >
              <RichTextEditor.Link className={classes.linkButton} />
            </span>
            <ToolbarButton
              label={t("game.page.discussion.toolbar.unlink")}
              ariaLabel={t("game.page.discussion.toolbar.unlink")}
              onClick={() => editor?.chain().focus().unsetLink().run()}
            />
          </RichTextEditor.Toolbar>

          <RichTextEditor.Content />

          <LoadingOverlay
            visible={
              uploadImageMutation.isPending || publishPostMutation.isPending
            }
            zIndex={1000}
            overlayProps={{ radius: "sm", blur: 1 }}
          />
        </RichTextEditor>
        <Group className="w-full flex-nowrap items-center justify-between">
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
              <button
                {...props}
                type="button"
                className={classes.imageButton}
                data-testid="discussion-composer-image"
              >
                <IconPlus size={16} />
                {t("game.page.discussion.image")}
              </button>
            )}
          </FileButton>
          <button
            type="button"
            className="h-10 w-[120px] rounded-lg border-0 bg-brand text-[15px] font-semibold text-brand-filled-text disabled:opacity-60"
            disabled={publishPostMutation.isPending}
            onClick={() => {
              if (selectedGameId == undefined) {
                gameSelectModalUtils.open();
                return;
              }
              publishPostMutation.mutate();
            }}
            data-testid="discussion-composer-submit"
          >
            {t("actions.submit")}
          </button>
        </Group>
      </section>
    </PostImageLightboxContext>
  );
};

export { GameDiscussionComposer };
