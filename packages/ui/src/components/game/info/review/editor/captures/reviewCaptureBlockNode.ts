import { mergeAttributes, Node } from "@tiptap/core";
import { ReactNodeViewRenderer } from "@tiptap/react";
import { ReviewCaptureNodeView } from "./ReviewCaptureNodeView";
import {
  createLocalReviewCaptureId,
  normalizeCaptureIds,
  parseCaptureIdsAttribute,
  REVIEW_CAPTURE_HTML_ATTR,
  REVIEW_CAPTURE_NODE_NAME,
} from "./reviewEditorCaptureModel";

/**
 * Atom block node for 1–3 review captures. It serializes to the exact
 * canonical marker `<div data-review-captures="uuid1,uuid2"></div>`; client
 * only attributes (localId, uploadIds, upload previews/status) are never
 * rendered.
 */
export const ReviewCaptureBlockNode = Node.create({
  name: REVIEW_CAPTURE_NODE_NAME,
  group: "block",
  atom: true,
  selectable: true,
  isolating: true,
  draggable: true,

  addAttributes() {
    return {
      captureIds: {
        default: [],
        parseHTML: (element) =>
          parseCaptureIdsAttribute(
            element.getAttribute(REVIEW_CAPTURE_HTML_ATTR),
          ),
        renderHTML: (attributes) => {
          const ids = normalizeCaptureIds(attributes.captureIds);
          if (ids.length === 0) return {};
          return { [REVIEW_CAPTURE_HTML_ATTR]: ids.join(",") };
        },
      },
      localId: {
        default: null,
        parseHTML: () => createLocalReviewCaptureId(),
        renderHTML: () => null,
        rendered: false,
      },
      // Pending local upload slots (1–3) rendered in the editor grid until the
      // publish converts them to `captureIds`. Never serialized to review HTML.
      uploadIds: {
        default: [],
        parseHTML: () => [],
        renderHTML: () => null,
        rendered: false,
      },
    };
  },

  parseHTML() {
    return [
      {
        tag: `div[${REVIEW_CAPTURE_HTML_ATTR}]`,
        getAttrs: (element) => {
          if (!(element instanceof HTMLElement)) return false;
          const ids = parseCaptureIdsAttribute(
            element.getAttribute(REVIEW_CAPTURE_HTML_ATTR),
          );
          if (ids.length === 0) return false;
          return { captureIds: ids };
        },
      },
    ];
  },

  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes)];
  },

  addNodeView() {
    return ReactNodeViewRenderer(ReviewCaptureNodeView, {
      attrs: ({ node }) => ({
        "data-slot": "review-editor-capture-block",
        "data-capture-ids": normalizeCaptureIds(node.attrs.captureIds).join(
          ",",
        ),
      }),
    });
  },
});
