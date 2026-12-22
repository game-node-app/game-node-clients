import type { Editor } from "@tiptap/core";
import { useEditorState } from "@tiptap/react";
import { RichTextEditor } from "@mantine/tiptap";
import { useTranslation } from "@repo/locales";
import { cn } from "#@/util";
import styles from "./PostEditorToolbar.module.css";

export interface PostEditorToolbarProps {
  editor: Editor | null;
  layout?: "web" | "mobile";
}

interface ToolbarButtonProps {
  label: string;
  ariaLabel: string;
  active: boolean;
  onClick: () => void;
}

function ToolbarButton({
  label,
  ariaLabel,
  active,
  onClick,
}: ToolbarButtonProps) {
  return (
    <button
      type={"button"}
      className={styles.button}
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
}

/**
 * Formatting commands of the post editors: B, I, U, S, Link, Remove link.
 * Shared by the game discussion and feed composers so both keep the same
 * Tiptap commands and aria-pressed state.
 */
export function PostEditorToolbar({
  editor,
  layout = "web",
}: PostEditorToolbarProps) {
  const { t } = useTranslation();
  const activeFormats = useEditorState({
    editor,
    selector: ({ editor: currentEditor }) => ({
      bold: currentEditor?.isActive("bold") ?? false,
      italic: currentEditor?.isActive("italic") ?? false,
      underline: currentEditor?.isActive("underline") ?? false,
      strike: currentEditor?.isActive("strike") ?? false,
      link: currentEditor?.isActive("link") ?? false,
    }),
  });

  return (
    <RichTextEditor.Toolbar
      className={cn(styles.toolbar, layout === "mobile" && styles.toolbarMobile)}
    >
      <ToolbarButton
        label={t("game.page.discussion.toolbar.bold")}
        ariaLabel={t("game.page.discussion.toolbar.boldLabel")}
        active={activeFormats?.bold ?? false}
        onClick={() => editor?.chain().focus().toggleBold().run()}
      />
      <ToolbarButton
        label={t("game.page.discussion.toolbar.italic")}
        ariaLabel={t("game.page.discussion.toolbar.italicLabel")}
        active={activeFormats?.italic ?? false}
        onClick={() => editor?.chain().focus().toggleItalic().run()}
      />
      <ToolbarButton
        label={t("game.page.discussion.toolbar.underline")}
        ariaLabel={t("game.page.discussion.toolbar.underlineLabel")}
        active={activeFormats?.underline ?? false}
        onClick={() => editor?.chain().focus().toggleUnderline().run()}
      />
      <ToolbarButton
        label={t("game.page.discussion.toolbar.strike")}
        ariaLabel={t("game.page.discussion.toolbar.strikeLabel")}
        active={activeFormats?.strike ?? false}
        onClick={() => editor?.chain().focus().toggleStrike().run()}
      />
      <span className={styles.divider} aria-hidden />
      <span
        className={styles.linkControl}
        data-label={t("game.page.discussion.toolbar.link")}
      >
        <RichTextEditor.Link />
      </span>
      {/* Phones have no room for a command that does nothing outside a link. */}
      {layout === "web" || activeFormats?.link ? (
        <ToolbarButton
          label={t("game.page.discussion.toolbar.unlink")}
          ariaLabel={t("game.page.discussion.toolbar.unlink")}
          active={activeFormats?.link ?? false}
          onClick={() => editor?.chain().focus().unsetLink().run()}
        />
      ) : null}
    </RichTextEditor.Toolbar>
  );
}
