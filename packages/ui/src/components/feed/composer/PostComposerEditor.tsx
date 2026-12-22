import { useEffect, useRef, type RefObject } from "react";
import { RichTextEditor } from "@mantine/tiptap";
import type { Editor } from "@tiptap/core";
import { useEditor } from "@tiptap/react";
import { useTranslation } from "@repo/locales";
import { cn } from "#@/util";
import { createPostEditorExtensions } from "./postEditorExtensions";
import { PostEditorToolbar } from "./PostEditorToolbar";
import type { PostDraftController } from "./usePostDraft";
import styles from "./PostComposer.module.css";

export interface UsePostComposerTiptapOptions {
  placeholder?: string;
  active?: boolean;
  focusRequest?: number;
}

/** Creates the Tiptap editor bound to the draft controller and keeps it in sync. */
export function usePostComposerTiptap(
  controller: PostDraftController,
  options: UsePostComposerTiptapOptions = {},
) {
  const { t } = useTranslation();
  const resolvedPlaceholder = options.placeholder ?? t("feed.composer.placeholder");
  const rootRef = useRef<HTMLDivElement>(null);
  const content = controller.content;
  const active = options.active ?? true;
  const focusRequest = options.focusRequest ?? 0;

  const editor = useEditor({
    immediatelyRender: false,
    extensions: createPostEditorExtensions(resolvedPlaceholder),
    content: content || "",
    onUpdate: ({ editor: currentEditor }) => {
      controller.setContent(
        currentEditor.isEmpty ? "" : currentEditor.getHTML(),
      );
    },
  });

  useEffect(() => {
    if (!editor) return;
    const current = editor.isEmpty ? "" : editor.getHTML();
    if (content !== current) {
      editor.commands.setContent(content || "", { emitUpdate: false });
    }
  }, [content, editor]);

  useEffect(() => {
    if (!editor || !active) return;
    editor.commands.focus("end");
    rootRef.current?.scrollIntoView({ block: "nearest" });
    // Only react to an explicit open/switch request, not to every edit.
    // oxlint-disable-next-line react/exhaustive-deps
  }, [active, focusRequest, editor]);

  return { editor, rootRef };
}

export interface PostComposerEditorSurfaceProps {
  editor: Editor | null;
  layout?: "web" | "mobile";
  toolbarPlacement?: "top" | "bottom" | "none";
  rootRef?: RefObject<HTMLDivElement | null>;
}

export function PostComposerEditorSurface({
  editor,
  layout = "web",
  toolbarPlacement = "top",
  rootRef,
}: PostComposerEditorSurfaceProps) {
  const toolbar =
    toolbarPlacement === "none" ? null : (
      <PostEditorToolbar editor={editor} layout={layout} />
    );

  return (
    <div
      ref={rootRef}
      data-slot={"post-composer-editor"}
      data-layout={layout}
    >
      <RichTextEditor
        editor={editor}
        className={styles.editorRoot}
        classNames={{
          content: cn(
            styles.editorContent,
            layout === "mobile" && styles.editorContentMobile,
          ),
        }}
      >
        {toolbarPlacement === "top" ? toolbar : null}
        <RichTextEditor.Content />
        {toolbarPlacement === "bottom" ? toolbar : null}
      </RichTextEditor>
    </div>
  );
}

export interface PostComposerEditorProps extends UsePostComposerTiptapOptions {
  controller: PostDraftController;
  layout?: "web" | "mobile";
  toolbarPlacement?: "top" | "bottom" | "none";
}

export function PostComposerEditor({
  controller,
  layout = "web",
  toolbarPlacement = "top",
  ...options
}: PostComposerEditorProps) {
  const { editor, rootRef } = usePostComposerTiptap(controller, options);
  return (
    <PostComposerEditorSurface
      editor={editor}
      layout={layout}
      toolbarPlacement={toolbarPlacement}
      rootRef={rootRef}
    />
  );
}

/** Stands alone inside the pinned bottom bar of the mobile layout. */
export function PostComposerPinnedToolbar({ editor }: { editor: Editor | null }) {
  return (
    <RichTextEditor editor={editor} className={styles.toolbarRoot}>
      <PostEditorToolbar editor={editor} layout="mobile" />
    </RichTextEditor>
  );
}
