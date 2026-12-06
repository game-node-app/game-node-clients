import { type ComponentPropsWithoutRef, useSyncExternalStore } from "react";
import { createDocument, getHTMLFromFragment, getSchema } from "@tiptap/core";
import type { Schema } from "@tiptap/pm/model";
import { StarterKit } from "@tiptap/starter-kit";

// Review and comment editors are StarterKit plus Placeholder, which adds no nodes or marks.
let schema: Schema | undefined;

/**
 * Review or comment HTML reduced to what the editors' schema allows, as the read-only editor
 * would render it: unknown tags and attributes are dropped and links keep the Link extension's
 * URL check. Needs a DOM (browser only).
 */
export function renderRichTextHtml(content: string): string {
  schema ??= getSchema([StarterKit]);
  try {
    return getHTMLFromFragment(createDocument(content, schema).content, schema);
  } catch (error) {
    console.error(error);
    return "";
  }
}

const subscribeNever = () => () => {};

interface RichTextContentProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    "children" | "content" | "dangerouslySetInnerHTML"
  > {
  content: string | null | undefined;
}

/**
 * Read-only review/comment text with the same markup as Tiptap's `EditorContent`.
 *
 * A non-editable `useEditor` per card created a whole editor (schema, plugins, view) for each
 * one: trending reviews alone cost ~400 ms at app start on a mid-range phone. This parses the
 * content once through the same schema instead. The server render and hydration leave it empty,
 * as `immediatelyRender: false` did.
 */
export const RichTextContent = ({
  content,
  ...others
}: RichTextContentProps) => {
  const isClient = useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false,
  );
  const html = isClient && content ? renderRichTextHtml(content) : "";

  return (
    <div {...others}>
      <div
        // Tiptap injects `.ProseMirror` base styles only once an editor exists.
        className={
          "tiptap ProseMirror relative whitespace-pre-wrap break-words"
        }
        translate={"no"}
        // sanitized: rebuilt from the editor schema above
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
};
