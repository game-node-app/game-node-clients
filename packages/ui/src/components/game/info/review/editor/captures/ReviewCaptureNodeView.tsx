import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { ActionIcon } from "@mantine/core";
import { NodeViewWrapper, type NodeViewProps } from "@tiptap/react";
import { useTranslation } from "@repo/locales";
import { CaptureResponseDto } from "@repo/wrapper/server";
import {
  IconAlertCircle,
  IconRefresh,
  IconTrash,
  IconUpload,
} from "@tabler/icons-react";
import {
  getCaptureCropStyle,
  getCaptureImageUrl,
} from "#@/components/captures/util/captureConstants";
import {
  normalizeCaptureIds,
  normalizeUploadIds,
} from "./reviewEditorCaptureModel";
import { useReviewEditorCaptures } from "./ReviewEditorCapturesContext";
import styles from "./ReviewEditorCaptures.module.css";

const ACTION_BUTTON_CLASS =
  "inline-flex h-8 items-center gap-1.5 rounded-md border border-line-strong bg-paper-2 px-2.5 text-[12px] font-semibold text-foreground hover:bg-paper-3 disabled:cursor-not-allowed disabled:opacity-50";

export function ReviewCaptureNodeView({ node, editor, getPos }: NodeViewProps) {
  const { t } = useTranslation();
  const context = useReviewEditorCaptures();
  const selectBlock = context.selectBlock;
  const beginCaptureDrag = context.beginCaptureDrag;
  const endCaptureDrag = context.endCaptureDrag;
  const canDropCaptureOn = context.canDropCaptureOn;
  const mergeCaptureInto = context.mergeCaptureInto;
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [isMergeTarget, setIsMergeTarget] = useState(false);
  const localId = (node.attrs.localId as string | null) ?? null;
  const captureIds = useMemo(
    () => normalizeCaptureIds(node.attrs.captureIds),
    [node.attrs.captureIds],
  );
  const uploadIds = useMemo(() => {
    const normalized = normalizeUploadIds(node.attrs.uploadIds);
    if (normalized.length > 0) return normalized;
    return localId && context.uploads[localId] ? [localId] : [];
  }, [context.uploads, localId, node.attrs.uploadIds]);
  const upload =
    uploadIds.length === 1 ? context.uploads[uploadIds[0]] : undefined;
  const isSelected = !!localId && context.selectedLocalId === localId;
  const uploadIdsKey = uploadIds.join(",");
  const visibleCaptureIds = useMemo(() => {
    if (captureIds.length > 0) return captureIds;
    return uploadIds
      .map((uploadId) => context.uploads[uploadId]?.captureId)
      .filter((captureId): captureId is string => !!captureId);
  }, [captureIds, context.uploads, uploadIds]);
  const visibleCaptureIdsKey = visibleCaptureIds.join(",");
  // A single upload slot resolves to its capture while still tied to the
  // pending block (e.g. after an upload was accepted but the save failed).
  const effectiveCaptureIds =
    captureIds.length > 0
      ? captureIds
      : uploadIds.length === 1 && upload?.captureId
        ? [upload.captureId]
        : [];
  const multiUploads = uploadIds.map((uploadId) => {
    const item = context.uploads[uploadId];
    const captureId = item?.captureId ?? null;
    const state = captureId ? context.getCaptureState(captureId) : undefined;
    const readyCapture = state?.status === "ready" ? state.capture : undefined;
    const src = readyCapture
      ? getCaptureImageUrl(readyCapture.imageUrl || readyCapture.storageKey)
      : (item?.previewUrl ?? state?.previewUrl);
    const alt =
      readyCapture?.caption ??
      readyCapture?.game?.name ??
      item?.file.name ??
      t("captures.common.unknownGame");
    return { uploadId, item, captureId, state, readyCapture, src, alt };
  });
  const failedMultiUploadIds = uploadIds.filter(
    (uploadId) => context.uploads[uploadId]?.status === "failed",
  );
  const allMultiUploadsPending =
    uploadIds.length > 0 &&
    uploadIds.every((uploadId) => {
      const status = context.uploads[uploadId]?.status;
      return status === "pending" || status === "uploading";
    });

  // The ProseMirror node view wrapper is the direct child of .ProseMirror. It
  // carries the test/slot attributes and handles block selection on click.
  useLayoutEffect(() => {
    const wrapper = wrapperRef.current;
    const outer = wrapper?.parentElement;
    if (!outer) return;
    outer.setAttribute("data-slot", "review-editor-capture-block");
    outer.setAttribute("data-capture-ids", visibleCaptureIdsKey);
    outer.setAttribute("data-upload-ids", uploadIdsKey);
    outer.setAttribute("data-selected", isSelected ? "true" : "false");

    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest("button")) return;
      if (context.readOnly) return;
      const pos = getPos();
      if (typeof pos === "number") {
        editor.commands.setNodeSelection(pos);
      }
      if (localId) selectBlock(localId);
    };
    // Action controls are not drag sources. Cancelling here also stops the
    // browser from dragging their labels into the editor as plain text.
    const onDragStart = (event: DragEvent) => {
      const target = event.target as HTMLElement | null;
      if (context.readOnly || target?.closest("button")) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      if (localId) beginCaptureDrag(localId);
    };
    const onDragEnd = () => {
      endCaptureDrag();
      setIsMergeTarget(false);
    };
    const onDragOver = (event: DragEvent) => {
      if (!localId || !canDropCaptureOn(localId)) {
        setIsMergeTarget((previous) => (previous ? false : previous));
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
      setIsMergeTarget(true);
    };
    const onDragLeave = (event: DragEvent) => {
      const related = event.relatedTarget as Node | null;
      if (!related || !outer.contains(related)) {
        setIsMergeTarget(false);
      }
    };
    const onDrop = (event: DragEvent) => {
      if (!localId || !canDropCaptureOn(localId)) {
        setIsMergeTarget(false);
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      setIsMergeTarget(false);
      mergeCaptureInto(localId);
    };
    outer.addEventListener("click", onClick);
    outer.addEventListener("dragstart", onDragStart);
    outer.addEventListener("dragover", onDragOver);
    outer.addEventListener("dragleave", onDragLeave);
    outer.addEventListener("drop", onDrop);
    window.addEventListener("dragend", onDragEnd);
    return () => {
      outer.removeEventListener("click", onClick);
      outer.removeEventListener("dragstart", onDragStart);
      outer.removeEventListener("dragover", onDragOver);
      outer.removeEventListener("dragleave", onDragLeave);
      outer.removeEventListener("drop", onDrop);
      window.removeEventListener("dragend", onDragEnd);
    };
  }, [
    beginCaptureDrag,
    canDropCaptureOn,
    context.readOnly,
    editor,
    endCaptureDrag,
    getPos,
    isSelected,
    localId,
    mergeCaptureInto,
    selectBlock,
    uploadIdsKey,
    visibleCaptureIdsKey,
  ]);

  const statesForActions = visibleCaptureIds.map((id) =>
    context.getCaptureState(id),
  );
  const hasInlineActions =
    failedMultiUploadIds.length > 0 ||
    upload?.status === "failed" ||
    statesForActions.some(
      (state) => state.status === "deleted" || state.status === "failed",
    );
  const selectedActions =
    !context.readOnly &&
    isSelected &&
    context.layout === "web" &&
    localId &&
    !hasInlineActions ? (
      <div
        className={styles.captureActions}
        data-slot="review-editor-capture-actions"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          className={ACTION_BUTTON_CLASS}
          data-action="replace"
          onClick={() => context.openReplacePicker(localId, visibleCaptureIds)}
        >
          {t("review.editor.actions.replace")}
        </button>
        <button
          type="button"
          className={ACTION_BUTTON_CLASS}
          data-action="up"
          disabled={!context.canMoveBlock(localId, -1)}
          onClick={() => context.moveBlock(localId, -1)}
        >
          {t("review.editor.actions.moveUp")}
        </button>
        <button
          type="button"
          className={ACTION_BUTTON_CLASS}
          data-action="down"
          disabled={!context.canMoveBlock(localId, 1)}
          onClick={() => context.moveBlock(localId, 1)}
        >
          {t("review.editor.actions.moveDown")}
        </button>
        <button
          type="button"
          className={ACTION_BUTTON_CLASS}
          data-action="remove"
          onClick={() => context.removeBlock(localId)}
        >
          {t("review.editor.actions.remove")}
        </button>
      </div>
    ) : null;

  let content: React.ReactNode = null;

  if (uploadIds.length > 1) {
    content = (
      <>
        <div
          className={styles.captureGrid}
          data-count={uploadIds.length}
          data-layout={context.layout}
          data-slot={
            allMultiUploadsPending
              ? "review-editor-capture-pending"
              : "review-editor-capture-grid"
          }
          data-drag-handle={context.readOnly ? undefined : "true"}
        >
          {multiUploads.map(
            ({ uploadId, item, captureId, state, readyCapture, src, alt }) => (
              <div
                key={uploadId}
                className={styles.captureTile}
                data-capture-id={captureId ?? uploadId}
                data-local-id={uploadId}
                data-upload-status={item?.status ?? "missing"}
                data-capture-state={state?.status}
              >
                {src ? (
                  <img
                    src={src}
                    alt={alt}
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    className={styles.captureTileImage}
                    style={
                      readyCapture
                        ? getCaptureCropStyle(readyCapture.crop)
                        : undefined
                    }
                  />
                ) : null}
                {!context.readOnly && item && item.status !== "uploading" ? (
                  <ActionIcon
                    variant="default"
                    size={28}
                    radius="md"
                    className={styles.captureTileAction}
                    data-slot="review-editor-capture-tile-remove"
                    aria-label={t("review.editor.actions.remove")}
                    onClick={(event) => {
                      event.stopPropagation();
                      context.removeUpload(uploadId);
                    }}
                  >
                    <IconTrash size={16} stroke={2} aria-hidden />
                  </ActionIcon>
                ) : null}
              </div>
            ),
          )}
        </div>
        {failedMultiUploadIds.length > 0 ? (
          <div
            className={styles.captureStateBox}
            data-slot="review-editor-capture-failed"
            data-state="failed"
          >
            <span className={styles.captureStateIcon} aria-hidden>
              <IconAlertCircle size={18} />
            </span>
            <div className={styles.captureStateText}>
              <p className={styles.captureStateTitle}>
                {t("review.editor.captures.failedTitle")}
              </p>
              <p className={styles.captureStateHint}>
                {t("review.editor.captures.failedHint")}
              </p>
            </div>
            {!context.readOnly ? (
              <div className={styles.captureStateActions}>
                <button
                  type="button"
                  className={ACTION_BUTTON_CLASS}
                  onClick={(event) => {
                    event.stopPropagation();
                    for (const uploadId of failedMultiUploadIds) {
                      context.retryUpload(uploadId);
                    }
                  }}
                >
                  <IconRefresh size={14} />
                  {t("review.editor.actions.retry")}
                </button>
                <button
                  type="button"
                  className={ACTION_BUTTON_CLASS}
                  onClick={(event) => {
                    event.stopPropagation();
                    if (
                      localId &&
                      failedMultiUploadIds.length === uploadIds.length
                    ) {
                      context.removeBlock(localId);
                      return;
                    }
                    for (const uploadId of failedMultiUploadIds) {
                      context.removeUpload(uploadId);
                    }
                  }}
                >
                  <IconTrash size={14} />
                  {t("review.editor.actions.remove")}
                </button>
              </div>
            ) : null}
          </div>
        ) : null}
      </>
    );
  } else if (upload && upload.status === "pending") {
    content = (
      <div
        className={styles.captureGrid}
        data-count={1}
        data-layout={context.layout}
        data-slot="review-editor-capture-pending"
        data-drag-handle={context.readOnly ? undefined : "true"}
      >
        <div className={styles.captureTile} data-capture-id={upload.localId}>
          {upload.previewUrl ? (
            <img
              src={upload.previewUrl}
              alt={upload.file.name}
              loading="lazy"
              decoding="async"
              draggable={false}
              className={styles.captureTileImage}
            />
          ) : null}
        </div>
      </div>
    );
  } else if (upload && upload.status === "uploading") {
    content = (
      <div
        className={styles.captureStateBox}
        data-slot="review-editor-capture-uploading"
        data-state="uploading"
        data-drag-handle={context.readOnly ? undefined : "true"}
      >
        {upload.previewUrl ? (
          <img
            src={upload.previewUrl}
            alt=""
            className={styles.captureUploadPreview}
            aria-hidden
            draggable={false}
          />
        ) : (
          <span className={styles.captureStateIcon} aria-hidden>
            <IconUpload size={18} />
          </span>
        )}
        <div className={styles.captureStateText}>
          <p className={styles.captureStateTitle}>
            {t("review.editor.captures.uploadingTitle")}
          </p>
          <p className={styles.captureStateHint}>
            {t("review.editor.captures.uploadingHint")}
          </p>
        </div>
      </div>
    );
  } else if (upload && upload.status === "failed" && localId) {
    const failedUploadId = uploadIds[0] ?? localId;
    content = (
      <div
        className={styles.captureStateBox}
        data-slot="review-editor-capture-failed"
        data-state="failed"
        data-drag-handle={context.readOnly ? undefined : "true"}
      >
        <span className={styles.captureStateIcon} aria-hidden>
          <IconAlertCircle size={18} />
        </span>
        <div className={styles.captureStateText}>
          <p className={styles.captureStateTitle}>
            {t("review.editor.captures.failedTitle")}
          </p>
          <p className={styles.captureStateHint}>
            {t("review.editor.captures.failedHint")}
          </p>
        </div>
        {!context.readOnly ? (
          <div className={styles.captureStateActions}>
            <button
              type="button"
              className={ACTION_BUTTON_CLASS}
              onClick={(event) => {
                event.stopPropagation();
                context.retryUpload(failedUploadId);
              }}
            >
              <IconRefresh size={14} />
              {t("review.editor.actions.retry")}
            </button>
            <button
              type="button"
              className={ACTION_BUTTON_CLASS}
              onClick={(event) => {
                event.stopPropagation();
                context.removeUpload(failedUploadId);
              }}
            >
              <IconTrash size={14} />
              {t("review.editor.actions.remove")}
            </button>
          </div>
        ) : null}
      </div>
    );
  } else if (effectiveCaptureIds.length > 0) {
    const states = effectiveCaptureIds.map((id) => context.getCaptureState(id));

    if (states.every((state) => state.status === "ready")) {
      content = (
        <div
          className={styles.captureGrid}
          data-count={effectiveCaptureIds.length}
          data-layout={context.layout}
          data-drag-handle={context.readOnly ? undefined : "true"}
        >
          {states.map((state, index) => {
            const capture = state.capture as CaptureResponseDto;
            const src = getCaptureImageUrl(
              capture.imageUrl || capture.storageKey,
            );
            const alt =
              capture.caption ??
              capture.game?.name ??
              t("captures.common.unknownGame");
            return (
              <div
                key={effectiveCaptureIds[index]}
                className={styles.captureTile}
                data-capture-id={capture.id}
              >
                {src ? (
                  <img
                    src={src}
                    alt={alt}
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    className={styles.captureTileImage}
                    style={getCaptureCropStyle(capture.crop)}
                  />
                ) : null}
                {!context.readOnly && effectiveCaptureIds.length > 1 ? (
                  <ActionIcon
                    variant="default"
                    size={28}
                    radius="md"
                    className={styles.captureTileAction}
                    data-slot="review-editor-capture-tile-remove"
                    aria-label={t("review.editor.actions.remove")}
                    onClick={(event) => {
                      event.stopPropagation();
                      if (localId) context.removeCapture(localId, capture.id);
                    }}
                  >
                    <IconTrash size={16} stroke={2} aria-hidden />
                  </ActionIcon>
                ) : null}
              </div>
            );
          })}
        </div>
      );
    } else if (states.some((state) => state.status === "deleted")) {
      content = (
        <div
          className={styles.captureStateBox}
          data-slot="review-editor-capture-deleted"
          data-state="deleted"
          data-drag-handle={context.readOnly ? undefined : "true"}
        >
          <span className={styles.captureStateIcon} aria-hidden>
            <IconTrash size={18} />
          </span>
          <div className={styles.captureStateText}>
            <p className={styles.captureStateTitle}>
              {t("review.editor.captures.deletedTitle")}
            </p>
            <p className={styles.captureStateHint}>
              {t("review.editor.captures.deletedHint")}
            </p>
          </div>
          {!context.readOnly ? (
            <div className={styles.captureStateActions}>
              <button
                type="button"
                className={ACTION_BUTTON_CLASS}
                onClick={(event) => {
                  event.stopPropagation();
                  if (localId) {
                    context.openReplacePicker(localId, effectiveCaptureIds);
                  }
                }}
              >
                {t("review.editor.actions.replace")}
              </button>
              <button
                type="button"
                className={ACTION_BUTTON_CLASS}
                onClick={(event) => {
                  event.stopPropagation();
                  if (localId) context.removeBlock(localId);
                }}
              >
                {t("review.editor.actions.remove")}
              </button>
            </div>
          ) : null}
        </div>
      );
    } else if (states.some((state) => state.status === "failed")) {
      content = (
        <div
          className={styles.captureStateBox}
          data-slot="review-editor-capture-failed"
          data-state="failed"
          data-drag-handle={context.readOnly ? undefined : "true"}
        >
          <span className={styles.captureStateIcon} aria-hidden>
            <IconAlertCircle size={18} />
          </span>
          <div className={styles.captureStateText}>
            <p className={styles.captureStateTitle}>
              {t("review.editor.captures.failedTitle")}
            </p>
            <p className={styles.captureStateHint}>
              {t("review.editor.captures.failedHint")}
            </p>
          </div>
          {!context.readOnly ? (
            <div className={styles.captureStateActions}>
              <button
                type="button"
                className={ACTION_BUTTON_CLASS}
                onClick={(event) => {
                  event.stopPropagation();
                  if (localId) {
                    context.openReplacePicker(localId, effectiveCaptureIds);
                  }
                }}
              >
                {t("review.editor.actions.replace")}
              </button>
              <button
                type="button"
                className={ACTION_BUTTON_CLASS}
                onClick={(event) => {
                  event.stopPropagation();
                  if (localId) context.removeBlock(localId);
                }}
              >
                {t("review.editor.actions.remove")}
              </button>
            </div>
          ) : null}
        </div>
      );
    } else {
      const previewUrl = states.find((state) => state.previewUrl)?.previewUrl;
      content = (
        <div
          className={styles.captureStateBox}
          data-slot="review-editor-capture-processing"
          data-state="processing"
          data-drag-handle={context.readOnly ? undefined : "true"}
        >
          {previewUrl ? (
            <img
              src={previewUrl}
              alt=""
              className={styles.captureUploadPreview}
              aria-hidden
              draggable={false}
            />
          ) : (
            <span className={styles.captureStateIcon} aria-hidden>
              <IconRefresh size={18} />
            </span>
          )}
          <div className={styles.captureStateText}>
            <p className={styles.captureStateTitle}>
              {t("review.editor.captures.processing")}
            </p>
          </div>
        </div>
      );
    }
  }

  return (
    <NodeViewWrapper
      ref={wrapperRef}
      className={styles.captureBlock}
      contentEditable={false}
      data-selected={isSelected ? "true" : "false"}
      data-merge-target={isMergeTarget ? "true" : "false"}
      data-readonly={context.readOnly ? "true" : "false"}
      data-processing={
        statesHasProcessing(effectiveCaptureIds, context.getCaptureState)
          ? "true"
          : "false"
      }
    >
      {content}
      {selectedActions}
    </NodeViewWrapper>
  );
}

function statesHasProcessing(
  captureIds: string[],
  getCaptureState: ReturnType<
    typeof useReviewEditorCaptures
  >["getCaptureState"],
): boolean {
  return captureIds.some((id) => getCaptureState(id).status === "processing");
}
