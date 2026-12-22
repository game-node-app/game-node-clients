import { Link } from "@mantine/tiptap";
import Placeholder from "@tiptap/extension-placeholder";
import StarterKit from "@tiptap/starter-kit";

/** Post text only: images enter a post as captures. */
export const createPostEditorExtensions = (placeholder: string) => [
  // Mantine's Link replaces the one in StarterKit; two would share a name.
  StarterKit.configure({ link: false }),
  Link,
  Placeholder.configure({ placeholder }),
];
