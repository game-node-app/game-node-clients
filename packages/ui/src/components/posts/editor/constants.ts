import StarterKit from "@tiptap/starter-kit";
import { Link } from "@mantine/tiptap";
import Placeholder from "@tiptap/extension-placeholder";
import TextAlign from "@tiptap/extension-text-align";
// This import should be relative, otherwise hoisting fails
import { PostImage } from "./image/PostImage";

const DEFAULT_PLACEHOLDER =
  "Write your post here. You can also paste or drag-and-drop images.";

/**
 * Common post editor extensions. Composers that need a different placeholder
 * (e.g. the game discussion tab) build their own array instead of reusing the
 * shared one, so the default editor keeps its text.
 */
export const createPostEditorExtensions = (
  placeholder = DEFAULT_PLACEHOLDER,
) => [
  StarterKit.configure(),
  Link,
  TextAlign.configure({
    types: ["heading", "paragraph"],
  }),
  Placeholder.configure({
    placeholder,
  }),
  PostImage.configure(),
];

export const POST_EDITOR_EXTENSIONS = createPostEditorExtensions();

export const POST_EDITOR_PUBLISH_MUTATION_KEY = ["post", "editor", "mutation"];
