import type { Editor, JSONContent } from "@tiptap/core";
import { Fragment } from "@tiptap/pm/model";
import { isNodeSelection } from "@tiptap/core";
import {
  normalizeCaptureIds,
  REVIEW_CAPTURE_NODE_NAME,
} from "./reviewEditorCaptureModel";

export interface TopLevelCaptureNode {
  node: {
    attrs: Record<string, unknown>;
    nodeSize: number;
  };
  index: number;
  pos: number;
  localId: string | null;
  captureIds: string[];
}

export function findTopLevelCaptureByLocalId(
  editor: Editor | null,
  localId: string | null | undefined,
): TopLevelCaptureNode | null {
  if (!editor || !localId) return null;
  let found: TopLevelCaptureNode | null = null;
  let position = 0;
  let index = 0;

  editor.state.doc.forEach((child) => {
    if (
      found == null &&
      child.type.name === REVIEW_CAPTURE_NODE_NAME &&
      child.attrs.localId === localId
    ) {
      found = {
        node: child as unknown as TopLevelCaptureNode["node"],
        index,
        pos: position,
        localId,
        captureIds: normalizeCaptureIds(child.attrs.captureIds),
      };
    }
    position += child.nodeSize;
    index += 1;
  });

  return found;
}

export function findCaptureNodePositionByLocalId(
  editor: Editor | null,
  localId: string | null | undefined,
): number | null {
  return findTopLevelCaptureByLocalId(editor, localId)?.pos ?? null;
}

export function getTopLevelCaptureNodes(editor: Editor | null) {
  const nodes: Array<{
    localId: string | null;
    captureIds: string[];
    index: number;
    pos: number;
  }> = [];
  if (!editor) return nodes;
  let position = 0;
  let index = 0;
  editor.state.doc.forEach((child) => {
    if (child.type.name === REVIEW_CAPTURE_NODE_NAME) {
      nodes.push({
        localId:
          typeof child.attrs.localId === "string" ? child.attrs.localId : null,
        captureIds: normalizeCaptureIds(child.attrs.captureIds),
        index,
        pos: position,
      });
    }
    position += child.nodeSize;
    index += 1;
  });
  return nodes;
}

export function getSelectedCaptureLocalId(
  editor: Editor | null,
): string | null {
  if (!editor) return null;
  const selection = editor.state.selection;
  if (
    isNodeSelection(selection) &&
    selection.node.type.name === REVIEW_CAPTURE_NODE_NAME
  ) {
    const localId = selection.node.attrs.localId;
    return typeof localId === "string" ? localId : null;
  }
  return null;
}

export function getCaptureBlockReferenceCount(editor: Editor | null): number {
  if (!editor) return 0;
  return getTopLevelCaptureNodes(editor).reduce(
    (total, block) =>
      total + (block.captureIds.length > 0 ? block.captureIds.length : 1),
    0,
  );
}

export function getCaptureBlockIdsFromEditor(editor: Editor | null): string[] {
  if (!editor) return [];
  return getTopLevelCaptureNodes(editor).flatMap((block) => block.captureIds);
}

export function replaceDocumentWithChildren(
  editor: Editor,
  nodes: unknown[],
): void {
  if (editor.isDestroyed) return;
  const { doc, tr } = editor.state;
  const content = Fragment.fromArray(nodes as never[]);
  const newDoc = doc.type.create(doc.attrs, content, doc.marks);
  editor.view.dispatch(tr.replaceWith(0, doc.content.size, newDoc.content));
}

export function createCaptureSchemaNode(editor: Editor, json: JSONContent) {
  return editor.schema.nodeFromJSON(json);
}

export function replaceCaptureBlockWithNodes(
  editor: Editor,
  localId: string,
  replacementNodes: unknown[],
): boolean {
  const target = findTopLevelCaptureByLocalId(editor, localId);
  if (!target) return false;
  const children: unknown[] = [];
  editor.state.doc.forEach((child) => children.push(child));
  children.splice(target.index, 1, ...replacementNodes);
  replaceDocumentWithChildren(editor, children);
  return true;
}

export function removeCaptureBlockByLocalId(
  editor: Editor,
  localId: string,
): boolean {
  const target = findTopLevelCaptureByLocalId(editor, localId);
  if (!target) return false;
  const children: unknown[] = [];
  editor.state.doc.forEach((child) => children.push(child));
  children.splice(target.index, 1);
  replaceDocumentWithChildren(editor, children);
  return true;
}

export function moveCaptureBlockByLocalId(
  editor: Editor,
  localId: string,
  direction: -1 | 1,
): boolean {
  const children: unknown[] = [];
  editor.state.doc.forEach((child) => children.push(child));
  let index = -1;
  editor.state.doc.forEach((child, _offset, childIndex) => {
    if (
      index < 0 &&
      child.type.name === REVIEW_CAPTURE_NODE_NAME &&
      child.attrs.localId === localId
    ) {
      index = childIndex;
    }
  });
  if (index < 0) return false;
  const targetIndex = index + direction;
  if (targetIndex < 0 || targetIndex >= children.length) return false;
  const [node] = children.splice(index, 1);
  children.splice(targetIndex, 0, node);
  replaceDocumentWithChildren(editor, children);
  return true;
}

/**
 * Where new blocks should be inserted for the current editor selection:
 * after the top-level block containing the cursor, or replacing an empty
 * paragraph the cursor sits in. A capture NodeSelection inserts after it.
 */
export function getCaptureInsertionPoint(editor: Editor): {
  index: number;
  replaceIndex: number | null;
} {
  const { doc, selection } = editor.state;
  if (doc.childCount === 0) return { index: 0, replaceIndex: null };

  if (
    isNodeSelection(selection) &&
    selection.node.type.name === REVIEW_CAPTURE_NODE_NAME
  ) {
    let found = -1;
    let offset = 0;
    doc.forEach((child, _childOffset, childIndex) => {
      if (
        found < 0 &&
        nodeOffsetIsWithinSelection(offset, child.nodeSize, selection.from)
      ) {
        found = childIndex;
      }
      offset += child.nodeSize;
    });
    if (found >= 0) return { index: found + 1, replaceIndex: null };
  }

  const pos = Math.min(selection.from, doc.content.size);
  const resolved = doc.resolve(pos);
  if (resolved.depth === 0) {
    if (pos <= 0) return { index: 0, replaceIndex: null };
    const lastIndex = doc.childCount - 1;
    const last = doc.child(lastIndex);
    if (last.isTextblock && last.content.size === 0) {
      return { index: lastIndex, replaceIndex: lastIndex };
    }
    return { index: doc.childCount, replaceIndex: null };
  }

  const topIndex = resolved.index(0);
  const child = doc.child(topIndex);
  if (child.isTextblock && child.content.size === 0) {
    return { index: topIndex, replaceIndex: topIndex };
  }
  return { index: Math.min(topIndex + 1, doc.childCount), replaceIndex: null };
}

function nodeOffsetIsWithinSelection(
  offset: number,
  nodeSize: number,
  selectedFrom: number,
): boolean {
  return selectedFrom >= offset && selectedFrom < offset + nodeSize;
}

export function insertCaptureNodesAtCursor(
  editor: Editor,
  nodes: readonly unknown[],
): void {
  if (editor.isDestroyed || nodes.length === 0) return;
  const { doc } = editor.state;
  const { index, replaceIndex } = getCaptureInsertionPoint(editor);
  const children: unknown[] = [];
  doc.forEach((child) => children.push(child));

  if (replaceIndex != null) {
    const wasLast = replaceIndex === children.length - 1;
    children.splice(replaceIndex, 1, ...nodes);
    if (wasLast && editor.schema.nodes.paragraph) {
      children.push(editor.schema.nodes.paragraph.create());
    }
  } else {
    children.splice(index, 0, ...nodes);
  }

  replaceDocumentWithChildren(editor, children);
}
