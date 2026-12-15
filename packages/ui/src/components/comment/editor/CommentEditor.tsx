import { RichTextEditor } from "@mantine/tiptap";
import { useTranslation } from "@repo/locales";
import { cn } from "#@/util";
import { Placeholder } from "@tiptap/extension-placeholder";
import { EditorOptions, useEditor } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import { StarterKit } from "@tiptap/starter-kit";
import { useMemo } from "react";

interface Props extends Partial<EditorOptions> {
  onClick?: () => void;
  className?: string;
  /** Overrides the default comment prompt in the editor placeholder. */
  placeholderText?: string;
}

const createCommentEditorExtensions = (placeholder: string) => [
  StarterKit,
  Placeholder.configure({
    placeholder,
  }),
];

const CommentEditor = ({
  onClick,
  className,
  placeholderText,
  ...editorOptions
}: Props) => {
  const { t } = useTranslation();

  const placeholder = placeholderText ?? t("comment.placeholders.writeComment");
  const extensions = useMemo(
    () => createCommentEditorExtensions(placeholder),
    [placeholder],
  );

  const editor = useEditor(
    {
      ...editorOptions,
      extensions,
      immediatelyRender: false,
    },
    [editorOptions.content, extensions],
  );

  if (!editor) return null;

  return (
    <RichTextEditor
      editor={editor}
      className={cn("w-full h-full", className)}
      onClick={onClick}
    >
      {editor && (
        <BubbleMenu editor={editor}>
          <RichTextEditor.ControlsGroup>
            <RichTextEditor.Bold />
            <RichTextEditor.Italic />
          </RichTextEditor.ControlsGroup>
        </BubbleMenu>
      )}
      <RichTextEditor.Content />
    </RichTextEditor>
  );
};

export { CommentEditor, createCommentEditorExtensions };
