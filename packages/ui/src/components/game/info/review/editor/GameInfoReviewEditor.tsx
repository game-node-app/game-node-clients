import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type MutableRefObject,
  type ReactNode,
} from "react";
import { ActionIcon, Tooltip } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { useTranslation } from "@repo/locales";
import { CaptureResponseDto } from "@repo/wrapper/server";
import { Editor, generateHTML, type JSONContent } from "@tiptap/core";
import { Fragment } from "@tiptap/pm/model";
import { Placeholder } from "@tiptap/extension-placeholder";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import { StarterKit } from "@tiptap/starter-kit";
import {
  IconArrowDown,
  IconArrowUp,
  IconArrowsExchange,
  IconBold,
  IconH1,
  IconH2,
  IconH3,
  IconH4,
  IconItalic,
  IconList,
  IconListNumbers,
  IconPhotoPlus,
  IconQuote,
  IconSeparatorHorizontal,
  IconStrikethrough,
  IconTrash,
} from "@tabler/icons-react";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { useUploadCaptureMutation } from "#@/components/captures/hooks/useCaptureMutations";
import { CAPTURE_MAX_FILE_SIZE_BYTES } from "#@/components/captures/util/captureConstants";
import { CAPTURE_ACCEPTED_IMAGE_TYPES } from "#@/components/captures/upload/captureUploadTypes";
import { sheetModalStyles } from "#@/components/general/sheetModalStyles";
import { useReviewForUserIdAndGameId } from "#@/components/review/hooks/useReviewForUserIdAndGameId";
import { cn, Modal } from "#@/util";
import { ReviewCaptureBlockNode } from "./captures/reviewCaptureBlockNode";
import { ReviewCapturePicker } from "./captures/ReviewCapturePicker";
import {
  ReviewEditorCapturesContext,
  type LocalCaptureUpload,
  type ReviewEditorCapturesContextValue,
} from "./captures/ReviewEditorCapturesContext";
import { useEditorCaptureStates } from "./captures/useEditorCaptureStates";
import { useReviewEditorLayout } from "./captures/useReviewEditorLayout";
import {
  canMergeCaptureBlocks,
  findTopLevelCaptureByLocalId,
  findTopLevelCaptureByUploadId,
  getCaptureBlockReferenceCount,
  getSelectedCaptureLocalId,
  getTopLevelCaptureNodes,
  insertCaptureNodesAtCursor,
  mergeCaptureBlocks,
  moveCaptureBlockByLocalId,
  removeCaptureBlockByLocalId,
  replaceCaptureBlockWithNodes,
  replaceDocumentWithChildren,
  setCaptureBlockCaptureIds,
  setCaptureBlockUploadIds,
} from "./captures/reviewCaptureDocument";
import {
  chunkCaptureSelection,
  createCaptureBlockNodeJson,
  createLocalReviewCaptureId,
  createUploadBlockNodesJson,
  MAX_REVIEW_CAPTURE_REFERENCES,
  normalizeCaptureIds,
  normalizeUploadIds,
  REVIEW_CAPTURE_NODE_NAME,
  stripEditorCapturePlaceholders,
} from "./captures/reviewEditorCaptureModel";
import styles from "./captures/ReviewEditorCaptures.module.css";

export interface PreparedReviewCaptureContent {
  /** Final HTML with referenced local files replaced by their server capture IDs. */
  content: string;
  /** Applies the destructive cleanup after the review save succeeds. */
  commit: () => void;
}

export interface ReviewEditorCaptureApi {
  /** Uploads referenced local files and computes the publish HTML. */
  prepareForPublish: () => Promise<PreparedReviewCaptureContent>;
  getReferenceCount: () => number;
}

interface IGameInfoReviewEditorProps {
  editorRef?: MutableRefObject<Editor | null>;
  captureApiRef?: MutableRefObject<ReviewEditorCaptureApi | null>;
  gameId: number;
  gameName?: string;
  layout?: "web" | "mobile";
  /** Blocks file intake (drop/paste/picker upload) while a publish is in flight. */
  disabled?: boolean;
  onBlur: (html: string) => void;
  onUpdate?: (html: string) => void;
  onPickerOpenChange?: (open: boolean) => void;
  stickyOffset?: number;
}

export const createDefaultReviewEditorExtensions = (placeholder: string) => [
  // Capture merging draws its own drop target highlight; ProseMirror's
  // dropcursor can stay behind after an intercepted merge drop.
  StarterKit.configure({ trailingNode: false, dropcursor: false }),
  Placeholder.configure({
    placeholder,
  }),
  ReviewCaptureBlockNode,
];

export const DEFAULT_REVIEW_EDITOR_EXTENSIONS =
  createDefaultReviewEditorExtensions("");

type PickerState =
  | { mode: "add" }
  | { mode: "replace"; localId: string; captureIds: string[] }
  | null;

const acceptedTypes = CAPTURE_ACCEPTED_IMAGE_TYPES as readonly string[];

const pickerSheetStyles = {
  ...sheetModalStyles,
  content: { ...sheetModalStyles.content, height: "90dvh" },
};

function createPreviewUrl(file: File): string {
  return typeof URL !== "undefined" && typeof URL.createObjectURL === "function"
    ? URL.createObjectURL(file)
    : "";
}

const GameInfoReviewEditor = ({
  editorRef: externalEditorRef,
  captureApiRef,
  gameId,
  gameName = "",
  layout: layoutProp,
  disabled = false,
  onBlur,
  onUpdate,
  onPickerOpenChange,
}: IGameInfoReviewEditorProps) => {
  const { t } = useTranslation();
  const detectedLayout = useReviewEditorLayout();
  const layout = layoutProp ?? detectedLayout;
  const userId = useUserId();
  const reviewQuery = useReviewForUserIdAndGameId(userId, gameId);
  const uploadMutation = useUploadCaptureMutation({ notifyOnError: false });
  const uploadMutationRef = useRef(uploadMutation);
  uploadMutationRef.current = uploadMutation;
  const mountedRef = useRef(true);

  const previousContent = useMemo(
    () => reviewQuery.data?.content || "",
    [reviewQuery.data?.content],
  );

  const internalEditorRef = useRef<Editor | null>(null);
  const resolvedEditorRef = externalEditorRef ?? internalEditorRef;

  const [uploads, setUploadsState] = useState<
    Record<string, LocalCaptureUpload>
  >({});
  const uploadsRef = useRef<Record<string, LocalCaptureUpload>>({});
  const updateUploads = useCallback(
    (
      updater: (
        previous: Record<string, LocalCaptureUpload>,
      ) => Record<string, LocalCaptureUpload>,
    ) => {
      const next = updater(uploadsRef.current);
      uploadsRef.current = next;
      setUploadsState(next);
    },
    [],
  );

  const uploadPromisesRef = useRef<Map<string, Promise<void>>>(new Map());
  const dragSourceLocalIdRef = useRef<string | null>(null);
  const [captureBlocks, setCaptureBlocks] = useState<
    ReturnType<typeof getTopLevelCaptureNodes>
  >([]);
  const [selectedLocalId, setSelectedLocalId] = useState<string | null>(null);
  const [picker, setPicker] = useState<PickerState>(null);
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);

  const captureStates = useEditorCaptureStates({
    userId,
    reviewCaptures: reviewQuery.data?.captures,
    reviewCaptureStatuses: reviewQuery.data?.captureStatuses,
    localUploads: uploads,
  });
  const {
    captureCache,
    addKnownCaptures,
    getCaptureState,
    processingFailedIds,
  } = captureStates;
  const failedServerIdsRef = useRef<Set<string>>(processingFailedIds);
  failedServerIdsRef.current = processingFailedIds;

  const getCaptureStateRef = useRef(getCaptureState);
  getCaptureStateRef.current = getCaptureState;

  const blurRef = useRef(onBlur);
  blurRef.current = onBlur;
  const updateRef = useRef(onUpdate);
  updateRef.current = onUpdate;

  const handleFilesRef = useRef<(files: File[]) => void>(() => {});
  const disabledRef = useRef(disabled);
  disabledRef.current = disabled;

  const insertUploadBlockNodes = useCallback(
    (uploadIds: readonly string[]) => {
      const editor = resolvedEditorRef.current;
      if (!editor || editor.isDestroyed || uploadIds.length === 0) return;
      const nodes = createUploadBlockNodesJson(uploadIds).map((json) =>
        editor.schema.nodeFromJSON(json as JSONContent),
      );
      insertCaptureNodesAtCursor(editor, nodes);
    },
    [resolvedEditorRef],
  );

  const runUpload = useCallback(
    (localId: string, file: File) => {
      const promise = (async () => {
        if (!uploadsRef.current[localId]) return;
        updateUploads((previous) => {
          const entry = previous[localId];
          if (!entry) return previous;
          return {
            ...previous,
            [localId]: {
              ...entry,
              status: "uploading",
              captureId: null,
              errorMessage: undefined,
            },
          };
        });
        try {
          const accepted = await uploadMutationRef.current.mutateAsync({
            file,
            gameId,
          });
          if (!mountedRef.current || !uploadsRef.current[localId]) return;
          updateUploads((previous) => {
            const entry = previous[localId];
            if (!entry) return previous;
            return {
              ...previous,
              [localId]: {
                ...entry,
                status: "accepted",
                captureId: accepted.id,
                errorMessage: undefined,
              },
            };
          });
        } catch (error) {
          if (!mountedRef.current) return;
          updateUploads((previous) => {
            const entry = previous[localId];
            if (!entry) return previous;
            return {
              ...previous,
              [localId]: {
                ...entry,
                status: "failed",
                errorMessage:
                  error instanceof Error ? error.message : String(error),
              },
            };
          });
        }
      })().finally(() => {
        uploadPromisesRef.current.delete(localId);
      });
      uploadPromisesRef.current.set(localId, promise);
      return promise;
    },
    [gameId, updateUploads],
  );

  const handleFiles = useCallback(
    (files: File[]) => {
      if (disabledRef.current) return;
      const editor = resolvedEditorRef.current;
      if (!editor || files.length === 0) return;

      const validFiles: File[] = [];
      for (const file of files) {
        if (!acceptedTypes.includes(file.type)) {
          notifications.show({
            message: t("review.editor.captures.invalidType"),
            color: "red",
          });
          continue;
        }
        if (file.size > CAPTURE_MAX_FILE_SIZE_BYTES) {
          notifications.show({
            message: t("review.editor.captures.tooLarge"),
            color: "red",
          });
          continue;
        }
        validFiles.push(file);
      }
      if (validFiles.length === 0) return;

      const current = getCaptureBlockReferenceCount(editor);
      const remaining = MAX_REVIEW_CAPTURE_REFERENCES - current;
      if (remaining <= 0) {
        notifications.show({
          message: t("review.editor.captures.limitReached"),
          color: "red",
        });
        return;
      }
      const accepted = validFiles.slice(0, remaining);
      if (validFiles.length > remaining) {
        notifications.show({
          message: t("review.editor.captures.limitReached"),
          color: "red",
        });
      }
      const uploadsToStart = accepted.map((file) => {
        const localId = createLocalReviewCaptureId();
        return {
          file,
          localId,
          previewUrl: createPreviewUrl(file),
        };
      });
      updateUploads((previous) => {
        const next = { ...previous };
        for (const entry of uploadsToStart) {
          next[entry.localId] = {
            localId: entry.localId,
            file: entry.file,
            previewUrl: entry.previewUrl,
            status: "pending",
            captureId: null,
          };
        }
        return next;
      });
      insertUploadBlockNodes(uploadsToStart.map((entry) => entry.localId));
    },
    [insertUploadBlockNodes, resolvedEditorRef, t, updateUploads],
  );
  handleFilesRef.current = handleFiles;

  const editor = useEditor(
    {
      extensions: createDefaultReviewEditorExtensions(
        t("collectionEntry.placeholders.reviewContent"),
      ),
      content: previousContent,
      immediatelyRender: typeof window !== "undefined",
      editorProps: {
        handlePaste: (_view, event) => {
          const files = event.clipboardData?.files;
          if (files && files.length > 0) {
            const list = Array.from(files);
            if (list.some((file) => file.type.startsWith("image/"))) {
              handleFilesRef.current(list);
              return true;
            }
          }
          return false;
        },
      },
      onBlur: ({ editor: currentEditor }) => {
        blurRef.current(currentEditor.getHTML() ?? "");
      },
      onUpdate: ({ editor: currentEditor }) => {
        updateRef.current?.(currentEditor.getHTML() ?? "");
      },
    },
    [previousContent],
  );

  const activeFormats = useEditorState({
    editor,
    selector: ({ editor: currentEditor }) => ({
      bold: currentEditor?.isActive("bold") ?? false,
      italic: currentEditor?.isActive("italic") ?? false,
      strike: currentEditor?.isActive("strike") ?? false,
      h1: currentEditor?.isActive("heading", { level: 1 }) ?? false,
      h2: currentEditor?.isActive("heading", { level: 2 }) ?? false,
      h3: currentEditor?.isActive("heading", { level: 3 }) ?? false,
      h4: currentEditor?.isActive("heading", { level: 4 }) ?? false,
      quote: currentEditor?.isActive("blockquote") ?? false,
      bulletList: currentEditor?.isActive("bulletList") ?? false,
      orderedList: currentEditor?.isActive("orderedList") ?? false,
    }),
  });

  useEffect(() => {
    resolvedEditorRef.current = editor ?? null;
    if (!editor) {
      setCaptureBlocks([]);
      setSelectedLocalId(null);
      return;
    }

    setCaptureBlocks(getTopLevelCaptureNodes(editor));
    setSelectedLocalId(null);
    const sync = () => {
      setCaptureBlocks(getTopLevelCaptureNodes(editor));
      setSelectedLocalId(getSelectedCaptureLocalId(editor));
    };
    editor.on("update", sync);
    editor.on("selectionUpdate", sync);
    return () => {
      editor.off("update", sync);
      editor.off("selectionUpdate", sync);
      if (externalEditorRef) externalEditorRef.current = null;
    };
  }, [editor, externalEditorRef, resolvedEditorRef]);

  useEffect(() => {
    onPickerOpenChange?.(picker != null);
  }, [picker, onPickerOpenChange]);

  const canMoveBlock = useCallback(
    (localId: string, direction: -1 | 1) => {
      const editor = resolvedEditorRef.current;
      if (!editor) return false;
      let index = -1;
      let childCount = 0;
      editor.state.doc.forEach((child, _offset, childIndex) => {
        childCount += 1;
        if (
          index < 0 &&
          child.type.name === REVIEW_CAPTURE_NODE_NAME &&
          child.attrs.localId === localId
        ) {
          index = childIndex;
        }
      });
      if (index < 0) return false;
      if (direction === -1) return index > 0;
      return index < childCount - 1;
    },
    [resolvedEditorRef],
  );

  const moveBlock = useCallback(
    (localId: string, direction: -1 | 1) => {
      const editor = resolvedEditorRef.current;
      if (!editor) return;
      if (!canMoveBlock(localId, direction)) return;
      moveCaptureBlockByLocalId(editor, localId, direction);
      setSelectedLocalId(null);
    },
    [canMoveBlock, resolvedEditorRef],
  );

  const discardLocalUpload = useCallback(
    (localId: string) => {
      const upload = uploadsRef.current[localId];
      if (!upload) return;
      if (upload.previewUrl) {
        URL.revokeObjectURL?.(upload.previewUrl);
      }
      updateUploads((previous) => {
        if (!(localId in previous)) return previous;
        const next = { ...previous };
        delete next[localId];
        return next;
      });
    },
    [updateUploads],
  );

  const removeBlock = useCallback(
    (localId: string) => {
      const editor = resolvedEditorRef.current;
      if (!editor) return;
      const target = findTopLevelCaptureByLocalId(editor, localId);
      const removed = removeCaptureBlockByLocalId(editor, localId);
      if (!removed) return;
      const uploadIdsToDiscard = new Set(target?.uploadIds ?? []);
      if (uploadsRef.current[localId]) uploadIdsToDiscard.add(localId);
      for (const uploadId of uploadIdsToDiscard) {
        discardLocalUpload(uploadId);
        uploadPromisesRef.current.delete(uploadId);
      }
      setSelectedLocalId((current) => (current === localId ? null : current));
    },
    [discardLocalUpload, resolvedEditorRef],
  );

  const removeCapture = useCallback(
    (localId: string, captureId: string) => {
      const editor = resolvedEditorRef.current;
      if (!editor) return;
      const block = findTopLevelCaptureByLocalId(editor, localId);
      if (!block || !block.captureIds.includes(captureId)) return;
      if (block.captureIds.length <= 1) {
        removeBlock(localId);
        return;
      }
      setCaptureBlockCaptureIds(
        editor,
        localId,
        block.captureIds.filter((id) => id !== captureId),
      );
    },
    [removeBlock, resolvedEditorRef],
  );

  const beginCaptureDrag = useCallback((localId: string) => {
    dragSourceLocalIdRef.current = localId;
  }, []);

  const endCaptureDrag = useCallback(() => {
    dragSourceLocalIdRef.current = null;
  }, []);

  const canDropCaptureOn = useCallback(
    (targetLocalId: string) =>
      canMergeCaptureBlocks(
        resolvedEditorRef.current,
        dragSourceLocalIdRef.current,
        targetLocalId,
      ),
    [resolvedEditorRef],
  );

  const mergeCaptureInto = useCallback(
    (targetLocalId: string) => {
      const sourceLocalId = dragSourceLocalIdRef.current;
      dragSourceLocalIdRef.current = null;
      if (!sourceLocalId || sourceLocalId === targetLocalId) return false;
      const editor = resolvedEditorRef.current;
      if (!editor) return false;
      const merged = mergeCaptureBlocks(
        editor,
        sourceLocalId,
        targetLocalId,
      );
      if (merged) setSelectedLocalId(null);
      return merged;
    },
    [resolvedEditorRef],
  );

  const removeUpload = useCallback(
    (uploadId: string) => {
      const editor = resolvedEditorRef.current;
      if (!editor) return;
      const block = findTopLevelCaptureByUploadId(editor, uploadId);
      if (!block) {
        discardLocalUpload(uploadId);
        uploadPromisesRef.current.delete(uploadId);
        return;
      }
      if (!block.localId || block.uploadIds.length <= 1) {
        removeBlock(block.localId ?? uploadId);
        return;
      }
      const nextUploadIds = block.uploadIds.filter((id) => id !== uploadId);
      setCaptureBlockUploadIds(editor, block.localId, nextUploadIds);
      discardLocalUpload(uploadId);
      uploadPromisesRef.current.delete(uploadId);
    },
    [discardLocalUpload, removeBlock, resolvedEditorRef],
  );

  const retryUpload = useCallback(
    (localId: string) => {
      const upload = uploadsRef.current[localId];
      if (!upload) return;
      updateUploads((previous) => ({
        ...previous,
        [localId]: {
          ...previous[localId],
          status: "uploading",
          captureId: null,
          errorMessage: undefined,
        },
      }));
      void runUpload(localId, upload.file);
    },
    [runUpload, updateUploads],
  );

  const openReplacePicker = useCallback(
    (localId: string, captureIds: string[]) => {
      // A pending local upload has no capture id yet, so nothing is preselected.
      const upload = uploadsRef.current[localId];
      const nextCaptureIds = upload
        ? upload.captureId
          ? captureIds
          : []
        : captureIds;
      setPicker({ mode: "replace", localId, captureIds: nextCaptureIds });
    },
    [],
  );

  const openAddPicker = useCallback(() => {
    const editor = resolvedEditorRef.current;
    if (
      editor &&
      getCaptureBlockReferenceCount(editor) >= MAX_REVIEW_CAPTURE_REFERENCES
    ) {
      notifications.show({
        message: t("review.editor.captures.limitReached"),
        color: "red",
      });
      return;
    }
    setPicker({ mode: "add" });
  }, [resolvedEditorRef, t]);

  const handlePickerConfirm = useCallback(
    (ids: string[], captures: CaptureResponseDto[]) => {
      addKnownCaptures(captures);
      const editor = resolvedEditorRef.current;
      const currentPicker = picker;
      setPicker(null);
      if (!editor) return;
      const chunkJson = chunkCaptureSelection(ids).map((chunk, index) =>
        createCaptureBlockNodeJson(
          chunk,
          createLocalReviewCaptureId() ?? `capture-${index}`,
        ),
      );
      const nodes = chunkJson.map((json) =>
        editor.schema.nodeFromJSON(json as JSONContent),
      );
      if (currentPicker?.mode === "replace") {
        const target = findTopLevelCaptureByLocalId(
          editor,
          currentPicker.localId,
        );
        const uploadIdsToDiscard = new Set(target?.uploadIds ?? []);
        if (uploadsRef.current[currentPicker.localId]) {
          uploadIdsToDiscard.add(currentPicker.localId);
        }
        const replaced = replaceCaptureBlockWithNodes(
          editor,
          currentPicker.localId,
          nodes,
        );
        if (replaced) {
          for (const uploadId of uploadIdsToDiscard) {
            discardLocalUpload(uploadId);
            uploadPromisesRef.current.delete(uploadId);
          }
        } else {
          insertCaptureNodesAtCursor(editor, nodes);
        }
      } else {
        insertCaptureNodesAtCursor(editor, nodes);
      }
      setSelectedLocalId(null);
    },
    [addKnownCaptures, discardLocalUpload, picker, resolvedEditorRef],
  );

  const prepareForPublish =
    useCallback(async (): Promise<PreparedReviewCaptureContent> => {
      // Loop until every upload already started (e.g. an explicit retry)
      // settles, including any started while awaiting a previous batch.
      while (uploadPromisesRef.current.size > 0) {
        const pending = Array.from(uploadPromisesRef.current.values());
        await Promise.allSettled(pending);
      }
      const editor = resolvedEditorRef.current;
      if (!editor || editor.isDestroyed) {
        return { content: "", commit: () => {} };
      }

      // Upload only the local files still referenced by the final content.
      const referencedUploadIds = new Set<string>();
      const pendingUploads: Array<{ uploadId: string; file: File }> = [];
      editor.state.doc.forEach((child) => {
        if (child.type.name !== REVIEW_CAPTURE_NODE_NAME) return;
        const uploadIds = normalizeUploadIds(child.attrs.uploadIds);
        const localId =
          typeof child.attrs.localId === "string" ? child.attrs.localId : null;
        const childUploadIds =
          uploadIds.length > 0
            ? uploadIds
            : localId && uploadsRef.current[localId]
              ? [localId]
              : [];
        for (const uploadId of childUploadIds) {
          const upload = uploadsRef.current[uploadId];
          if (!upload) continue;
          referencedUploadIds.add(uploadId);
          if (!upload.captureId && !uploadPromisesRef.current.has(uploadId)) {
            pendingUploads.push({ uploadId, file: upload.file });
          }
        }
      });
      if (pendingUploads.length > 0) {
        await Promise.all(
          pendingUploads.map(({ uploadId, file }) => runUpload(uploadId, file)),
        );
      }

      let uploadFailed = false;
      for (const uploadId of referencedUploadIds) {
        const upload = uploadsRef.current[uploadId];
        if (!upload || !upload.captureId || upload.status === "failed") {
          uploadFailed = true;
        }
      }
      if (uploadFailed) {
        throw new Error("REVIEW_CAPTURE_UPLOAD_FAILED");
      }

      const failedServerIds = failedServerIdsRef.current;
      const nextChildren: unknown[] = [];
      let changed = false;

      editor.state.doc.forEach((child) => {
        if (child.type.name !== REVIEW_CAPTURE_NODE_NAME) {
          nextChildren.push(child);
          return;
        }
        const ids = normalizeCaptureIds(child.attrs.captureIds);
        const uploadIds = normalizeUploadIds(child.attrs.uploadIds);
        const localId =
          typeof child.attrs.localId === "string" ? child.attrs.localId : null;

        if (uploadIds.length > 0) {
          const resolvedIds = uploadIds
            .map((uploadId) => uploadsRef.current[uploadId]?.captureId)
            .filter(
              (captureId): captureId is string =>
                !!captureId && !failedServerIds.has(captureId),
            );
          const normalizedIds = normalizeCaptureIds(resolvedIds);
          if (normalizedIds.length === 0) {
            changed = true;
            return;
          }
          nextChildren.push(
            editor.schema.nodes[REVIEW_CAPTURE_NODE_NAME].create({
              captureIds: normalizedIds,
              uploadIds: [],
              localId,
            }),
          );
          changed = true;
          return;
        }

        const upload = localId ? uploadsRef.current[localId] : undefined;
        if (upload) {
          const captureId = upload.captureId!;
          if (
            ids.length === 1 &&
            ids[0].toLowerCase() === captureId.toLowerCase()
          ) {
            nextChildren.push(child);
          } else {
            nextChildren.push(
              editor.schema.nodes[REVIEW_CAPTURE_NODE_NAME].create({
                captureIds: [captureId],
                uploadIds: [],
                localId,
              }),
            );
            changed = true;
          }
          return;
        }

        if (ids.length === 0) {
          changed = true;
          return;
        }

        const kept = ids.filter((id) => !failedServerIds.has(id));
        if (kept.length === 0) {
          changed = true;
          return;
        }
        if (kept.length !== ids.length) {
          nextChildren.push(
            editor.schema.nodes[REVIEW_CAPTURE_NODE_NAME].create({
              captureIds: kept,
              uploadIds: [],
              localId,
            }),
          );
          changed = true;
          return;
        }
        nextChildren.push(child);
      });

      const finalDoc = changed
        ? editor.state.doc.copy(Fragment.fromArray(nextChildren as never[]))
        : editor.state.doc;
      const html = generateHTML(
        finalDoc.toJSON(),
        editor.extensionManager.extensions,
      );
      const content = stripEditorCapturePlaceholders(html, failedServerIds);

      const commit = () => {
        if (!editor.isDestroyed && changed) {
          replaceDocumentWithChildren(editor, nextChildren);
        }
        if (Object.keys(uploadsRef.current).length > 0) {
          for (const upload of Object.values(uploadsRef.current)) {
            if (upload.previewUrl) {
              URL.revokeObjectURL?.(upload.previewUrl);
            }
          }
          uploadPromisesRef.current.clear();
          updateUploads(() => ({}));
          setSelectedLocalId(null);
        }
      };

      return { content, commit };
    }, [resolvedEditorRef, runUpload, updateUploads]);

  const getReferenceCount = useCallback(() => {
    return getCaptureBlockReferenceCount(resolvedEditorRef.current);
  }, [resolvedEditorRef]);

  useEffect(() => {
    if (!captureApiRef) return;
    captureApiRef.current = { prepareForPublish, getReferenceCount };
  }, [captureApiRef, getReferenceCount, prepareForPublish]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      for (const upload of Object.values(uploadsRef.current)) {
        if (upload.previewUrl) {
          URL.revokeObjectURL?.(upload.previewUrl);
        }
      }
      if (captureApiRef) captureApiRef.current = null;
    };
  }, [captureApiRef]);

  const totalReferences = useMemo(() => {
    return captureBlocks.reduce((total, block) => {
      if (block.captureIds.length > 0) return total + block.captureIds.length;
      if (block.uploadIds.length > 0) {
        return (
          total +
          block.uploadIds.filter((uploadId) => !!uploads[uploadId]).length
        );
      }
      return total + (block.localId && uploads[block.localId] ? 1 : 0);
    }, 0);
  }, [captureBlocks, uploads]);

  const privateReferencesCount = useMemo(() => {
    let count = 0;
    for (const block of captureBlocks) {
      for (const id of block.captureIds) {
        const state = getCaptureState(id);
        if (
          state.status === "ready" &&
          state.capture &&
          state.capture.visibility !== CaptureResponseDto.visibility.PUBLIC
        ) {
          count += 1;
        }
      }
    }
    return count;
  }, [captureBlocks, getCaptureState]);

  const selectBlock = useCallback((localId: string) => {
    setSelectedLocalId(localId);
  }, []);

  const selectedBlock = useMemo(
    () =>
      selectedLocalId
        ? (captureBlocks.find((block) => block.localId === selectedLocalId) ??
          null)
        : null,
    [captureBlocks, selectedLocalId],
  );

  const pickerExistingIds = useMemo(() => {
    if (!picker) return [];
    if (picker.mode === "replace") {
      return captureBlocks
        .filter((block) => block.localId !== picker.localId)
        .flatMap((block) => block.captureIds);
    }
    return captureBlocks.flatMap((block) => block.captureIds);
  }, [captureBlocks, picker]);

  const pickerOtherReferences = useMemo(() => {
    if (!picker || picker.mode === "add") return totalReferences;
    const block = captureBlocks.find(
      (candidate) => candidate.localId === picker.localId,
    );
    const blockRefs = block
      ? block.captureIds.length > 0
        ? block.captureIds.length
        : 1
      : 0;
    return Math.max(0, totalReferences - blockRefs);
  }, [captureBlocks, picker, totalReferences]);

  const knownPickerCaptures = useMemo(() => {
    const map = new Map<string, CaptureResponseDto>();
    for (const capture of reviewQuery.data?.captures ?? []) {
      map.set(capture.id, capture);
    }
    for (const capture of Object.values(captureCache)) {
      map.set(capture.id, capture);
    }
    return Array.from(map.values());
  }, [captureCache, reviewQuery.data?.captures]);

  const contextValue: ReviewEditorCapturesContextValue = useMemo(
    () => ({
      layout,
      uploads,
      selectedLocalId,
      selectBlock,
      getCaptureState,
      openReplacePicker,
      moveBlock,
      canMoveBlock,
      removeBlock,
      removeCapture,
      beginCaptureDrag,
      endCaptureDrag,
      canDropCaptureOn,
      mergeCaptureInto,
      retryUpload,
      removeUpload,
      readOnly: false,
    }),
    [
      beginCaptureDrag,
      canDropCaptureOn,
      canMoveBlock,
      endCaptureDrag,
      getCaptureState,
      layout,
      mergeCaptureInto,
      moveBlock,
      openReplacePicker,
      removeBlock,
      removeCapture,
      removeUpload,
      retryUpload,
      selectBlock,
      selectedLocalId,
      uploads,
    ],
  );

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (disabledRef.current) return;
    if (event.dataTransfer?.types?.includes("Files")) {
      event.preventDefault();
      setIsDraggingFiles(true);
    }
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) {
      return;
    }
    setIsDraggingFiles(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDraggingFiles(false);
    if (disabledRef.current) return;
    const files = Array.from(event.dataTransfer?.files ?? []);
    handleFiles(files);
  };

  const pickerElement = picker ? (
    <ReviewCapturePicker
      layout={layout}
      mode={picker.mode}
      gameId={gameId}
      gameName={gameName}
      uploadDisabled={disabled}
      otherReferencesCount={pickerOtherReferences}
      existingCaptureIds={pickerExistingIds}
      currentBlockIds={picker.mode === "replace" ? picker.captureIds : []}
      knownCaptures={knownPickerCaptures}
      onCancel={() => setPicker(null)}
      onClose={() => setPicker(null)}
      onConfirm={handlePickerConfirm}
      onUploadFiles={(files) => {
        setPicker(null);
        handleFiles(files);
      }}
    />
  ) : null;

  if (reviewQuery.isPending || !editor) return null;

  return (
    <ReviewEditorCapturesContext.Provider value={contextValue}>
      <div
        className={styles.editorRoot}
        data-slot="review-editor"
        data-layout={layout}
        onDragEnter={handleDragOver}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {layout === "mobile" && selectedBlock ? (
          <div
            className={styles.mobileActions}
            data-slot="review-editor-mobile-actions"
          >
            <button
              type="button"
              className={styles.blockAction}
              onClick={(event) => {
                event.stopPropagation();
                if (selectedBlock.localId) {
                  openReplacePicker(
                    selectedBlock.localId,
                    selectedBlock.captureIds,
                  );
                }
              }}
            >
              <IconArrowsExchange size={18} aria-hidden />
              <span>{t("review.editor.actions.replace")}</span>
            </button>
            <button
              type="button"
              className={styles.blockAction}
              disabled={
                !selectedBlock.localId ||
                !canMoveBlock(selectedBlock.localId, -1)
              }
              onClick={(event) => {
                event.stopPropagation();
                if (selectedBlock.localId) {
                  moveBlock(selectedBlock.localId, -1);
                }
              }}
            >
              <IconArrowUp size={18} aria-hidden />
              <span>{t("review.editor.actions.moveUp")}</span>
            </button>
            <button
              type="button"
              className={styles.blockAction}
              disabled={
                !selectedBlock.localId ||
                !canMoveBlock(selectedBlock.localId, 1)
              }
              onClick={(event) => {
                event.stopPropagation();
                if (selectedBlock.localId) {
                  moveBlock(selectedBlock.localId, 1);
                }
              }}
            >
              <IconArrowDown size={18} aria-hidden />
              <span>{t("review.editor.actions.moveDown")}</span>
            </button>
            <button
              type="button"
              className={styles.blockAction}
              onClick={(event) => {
                event.stopPropagation();
                if (selectedBlock.localId) {
                  removeBlock(selectedBlock.localId);
                }
              }}
            >
              <IconTrash size={18} aria-hidden />
              <span>{t("review.editor.actions.remove")}</span>
            </button>
          </div>
        ) : (
          <div
            className={cn(
              styles.toolbar,
              layout === "mobile" && styles.toolbarMobile,
            )}
            data-slot="review-editor-toolbar"
            data-layout={layout}
          >
            <div className={styles.toolbarScroll}>
              <div className={styles.controls}>
                <TooltippedToolButton
                  label={t("review.editor.toolbar.bold")}
                  active={activeFormats?.bold ?? false}
                  onClick={() => editor.chain().focus().toggleBold().run()}
                >
                  <IconBold size={16} />
                </TooltippedToolButton>
                <TooltippedToolButton
                  label={t("review.editor.toolbar.italic")}
                  active={activeFormats?.italic ?? false}
                  onClick={() => editor.chain().focus().toggleItalic().run()}
                >
                  <IconItalic size={16} />
                </TooltippedToolButton>
                <TooltippedToolButton
                  label={t("review.editor.toolbar.strike")}
                  active={activeFormats?.strike ?? false}
                  onClick={() => editor.chain().focus().toggleStrike().run()}
                >
                  <IconStrikethrough size={16} />
                </TooltippedToolButton>
                <TooltippedToolButton
                  label={t("review.editor.toolbar.heading1")}
                  active={activeFormats?.h1 ?? false}
                  onClick={() =>
                    editor.chain().focus().toggleHeading({ level: 1 }).run()
                  }
                >
                  <IconH1 size={16} />
                </TooltippedToolButton>
                <TooltippedToolButton
                  label={t("review.editor.toolbar.heading2")}
                  active={activeFormats?.h2 ?? false}
                  onClick={() =>
                    editor.chain().focus().toggleHeading({ level: 2 }).run()
                  }
                >
                  <IconH2 size={16} />
                </TooltippedToolButton>
                <TooltippedToolButton
                  label={t("review.editor.toolbar.heading3")}
                  active={activeFormats?.h3 ?? false}
                  onClick={() =>
                    editor.chain().focus().toggleHeading({ level: 3 }).run()
                  }
                >
                  <IconH3 size={16} />
                </TooltippedToolButton>
                <TooltippedToolButton
                  label={t("review.editor.toolbar.heading4")}
                  active={activeFormats?.h4 ?? false}
                  onClick={() =>
                    editor.chain().focus().toggleHeading({ level: 4 }).run()
                  }
                >
                  <IconH4 size={16} />
                </TooltippedToolButton>
                <TooltippedToolButton
                  label={t("review.editor.toolbar.quote")}
                  active={activeFormats?.quote ?? false}
                  onClick={() =>
                    editor.chain().focus().toggleBlockquote().run()
                  }
                >
                  <IconQuote size={16} />
                </TooltippedToolButton>
                <TooltippedToolButton
                  label={t("review.editor.toolbar.bulletList")}
                  active={activeFormats?.bulletList ?? false}
                  onClick={() =>
                    editor.chain().focus().toggleBulletList().run()
                  }
                >
                  <IconList size={16} />
                </TooltippedToolButton>
                <TooltippedToolButton
                  label={t("review.editor.toolbar.orderedList")}
                  active={activeFormats?.orderedList ?? false}
                  onClick={() =>
                    editor.chain().focus().toggleOrderedList().run()
                  }
                >
                  <IconListNumbers size={16} />
                </TooltippedToolButton>
                <TooltippedToolButton
                  label={t("review.editor.toolbar.horizontalRule")}
                  active={false}
                  onClick={() =>
                    editor.chain().focus().setHorizontalRule().run()
                  }
                >
                  <IconSeparatorHorizontal size={16} />
                </TooltippedToolButton>
              </div>

              <span className={styles.toolbarSpacer} />
            </div>

            <span
              className={styles.counter}
              data-slot="review-editor-capture-counter"
            >
              {t("review.editor.toolbar.captureCounter", {
                count: totalReferences,
                max: MAX_REVIEW_CAPTURE_REFERENCES,
              })}
            </span>
            <button
              type="button"
              className={styles.captureButton}
              data-slot="review-editor-toolbar-capture"
              disabled={
                disabled || totalReferences >= MAX_REVIEW_CAPTURE_REFERENCES
              }
              onClick={openAddPicker}
            >
              <IconPhotoPlus size={15} />
              {t("review.editor.toolbar.capture")}
            </button>
          </div>
        )}

        {privateReferencesCount > 0 ? (
          <p
            className={styles.privateWarning}
            data-slot="review-editor-private-warning"
          >
            {t("review.editor.captures.privateWarning", {
              count: privateReferencesCount,
            })}
          </p>
        ) : null}

        <div
          className={cn(
            styles.content,
            layout === "mobile" && styles.contentMobile,
          )}
        >
          <EditorContent editor={editor} />
        </div>

        {isDraggingFiles ? (
          <div
            className={styles.dropOverlay}
            data-slot="review-editor-drop-overlay"
          >
            <span className={styles.dropTitle}>
              {t("review.editor.captures.dropTitle")}
            </span>
            <span className={styles.dropHint}>
              {t("review.editor.captures.dropHint")}
            </span>
          </div>
        ) : null}

        {layout === "mobile" ? (
          <Modal
            opened={picker != null}
            onClose={() => setPicker(null)}
            withCloseButton={false}
            padding={0}
            dialogLabel={t("review.editor.picker.title")}
            breakpoints={[0.9, 1]}
            initialBreakpoint={0.9}
            expandToScroll
            styles={pickerSheetStyles}
          >
            {pickerElement}
          </Modal>
        ) : (
          pickerElement
        )}
      </div>
    </ReviewEditorCapturesContext.Provider>
  );
};

function TooltippedToolButton({
  label,
  active,
  onClick,
  children,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Tooltip label={label}>
      <ActionIcon
        type="button"
        size="sm"
        variant={active ? "filled" : "subtle"}
        aria-label={label}
        aria-pressed={active}
        onClick={onClick}
      >
        {children}
      </ActionIcon>
    </Tooltip>
  );
}

export { GameInfoReviewEditor };
