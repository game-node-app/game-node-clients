import { useLayoutEffect, useMemo, useRef } from "react";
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
import { normalizeCaptureIds } from "./reviewEditorCaptureModel";
import { useReviewEditorCaptures } from "./ReviewEditorCapturesContext";
import styles from "./ReviewEditorCaptures.module.css";

const ACTION_BUTTON_CLASS =
  "inline-flex h-8 items-center gap-1.5 rounded-md border border-line-strong bg-paper-2 px-2.5 text-[12px] font-semibold text-foreground hover:bg-paper-3 disabled:cursor-not-allowed disabled:opacity-50";

export function ReviewCaptureNodeView({ node, editor, getPos }: NodeViewProps) {
  const { t } = useTranslation();
  const context = useReviewEditorCaptures();
  const selectBlock = context.selectBlock;
  const wrapperRef = useRef<HTMLDivElement>(null);
  const localId = (node.attrs.localId as string | null) ?? null;
  const captureIds = useMemo(
    () => normalizeCaptureIds(node.attrs.captureIds),
    [node.attrs.captureIds],
  );
  const upload = localId ? context.uploads[localId] : undefined;
  const isSelected = !!localId && context.selectedLocalId === localId;
  const captureIdsKey = captureIds.join(",");

  // The ProseMirror node view wrapper is the direct child of .ProseMirror. It
  // carries the test/slot attributes and handles block selection on click.
  useLayoutEffect(() => {
    const wrapper = wrapperRef.current;
    const outer = wrapper?.parentElement;
    if (!outer) return;
    outer.setAttribute("data-slot", "review-editor-capture-block");
    outer.setAttribute("data-capture-ids", captureIdsKey);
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
      }
    };
    outer.addEventListener("click", onClick);
    outer.addEventListener("dragstart", onDragStart);
    return () => {
      outer.removeEventListener("click", onClick);
      outer.removeEventListener("dragstart", onDragStart);
    };
  }, [
    captureIdsKey,
    context.readOnly,
    editor,
    getPos,
    isSelected,
    localId,
    selectBlock,
  ]);

  const statesForActions =
    captureIds.length > 0
      ? captureIds.map((id) => context.getCaptureState(id))
      : [];
  const hasInlineActions =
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
          onClick={() => context.openReplacePicker(localId, captureIds)}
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

  if (upload && upload.status === "pending") {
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
                context.retryUpload(localId);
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
                context.removeUpload(localId);
              }}
            >
              <IconTrash size={14} />
              {t("review.editor.actions.remove")}
            </button>
          </div>
        ) : null}
      </div>
    );
  } else if (captureIds.length > 0) {
    const states = captureIds.map((id) => context.getCaptureState(id));

    if (states.every((state) => state.status === "ready")) {
      content = (
        <div
          className={styles.captureGrid}
          data-count={captureIds.length}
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
                key={captureIds[index]}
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
                  if (localId) context.openReplacePicker(localId, captureIds);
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
                  if (localId) context.openReplacePicker(localId, captureIds);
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
      data-readonly={context.readOnly ? "true" : "false"}
      data-processing={
        statesHasProcessing(captureIds, context.getCaptureState)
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
