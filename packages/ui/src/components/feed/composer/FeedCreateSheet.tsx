import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import {
  IconCamera,
  IconChevronRight,
  IconPencil,
  IconPhoto,
  IconStar,
} from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import { cn } from "#@/util";

export interface FeedCreateSheetProps {
  opened: boolean;
  onClose: () => void;
  onPost: () => void;
  onCapture: () => void;
  onNodeDash: () => void;
  onTakePhoto: (files: File[]) => void;
}

const SWIPE_CLOSE_DISTANCE = 72;

interface CreateOptionProps {
  slot: string;
  icon: ReactNode;
  title: string;
  onClick: () => void;
}

function CreateOption({
  slot,
  icon,
  title,
  onClick,
}: CreateOptionProps) {
  return (
    <button
      type={"button"}
      data-slot={slot}
      onClick={onClick}
      className={
        "focus-visible:ring-focus flex min-h-16 w-full items-center gap-3 px-4 py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset"
      }
    >
      <span
        aria-hidden
        className={
          "bg-brand-tint text-[var(--gn-brand-light-text)] grid h-10 w-10 shrink-0 place-items-center rounded-full"
        }
      >
        {icon}
      </span>
      <span className={"text-foreground min-w-0 flex-1 text-base font-medium leading-5"}>
        {title}
      </span>
      <IconChevronRight
        size={18}
        className={"text-muted shrink-0"}
        aria-hidden
      />
    </button>
  );
}

/**
 * Bottom sheet behind the mobile "Criar" FAB: post, capture upload and
 * camera. Closes on swipe down, outside tap, Escape and the app back button
 * (the last two are handled by FeedComposerProvider, which owns the layers).
 */
export function FeedCreateSheet({
  opened,
  onClose,
  onPost,
  onCapture,
  onNodeDash,
  onTakePhoto,
}: FeedCreateSheetProps) {
  const { t } = useTranslation();
  const [dragOffset, setDragOffset] = useState(0);
  const dragStartRef = useRef<number | null>(null);
  const dragOffsetRef = useRef(0);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!opened || typeof document === "undefined") return;
    const node = dialogRef.current;
    if (!node) return;
    const getFocusable = () =>
      Array.from(
        node.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]):not([type="file"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      );
    const initial = getFocusable()[0] ?? node;
    initial.focus({ preventScroll: true });
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const focusable = getFocusable();
      if (focusable.length === 0) {
        event.preventDefault();
        node.focus({ preventScroll: true });
        return;
      }
      const active = document.activeElement as HTMLElement | null;
      const index = active ? focusable.indexOf(active) : -1;
      if (event.shiftKey) {
        if (index <= 0) {
          event.preventDefault();
          focusable[focusable.length - 1]?.focus({ preventScroll: true });
        }
      } else if (index === -1 || index === focusable.length - 1) {
        event.preventDefault();
        focusable[0]?.focus({ preventScroll: true });
      }
    };
    document.addEventListener("keydown", handleKeyDown, true);
    return () => document.removeEventListener("keydown", handleKeyDown, true);
  }, [opened]);

  if (!opened || typeof document === "undefined") return null;

  const setOffset = (value: number) => {
    dragOffsetRef.current = value;
    setDragOffset(value);
  };

  const startDrag = (clientY: number | undefined) => {
    dragStartRef.current = clientY ?? null;
    setOffset(0);
  };

  const moveDrag = (clientY: number | undefined) => {
    const start = dragStartRef.current;
    if (start == null || clientY == null) return;
    setOffset(Math.max(0, clientY - start));
  };

  const finishDrag = () => {
    const shouldClose = dragOffsetRef.current >= SWIPE_CLOSE_DISTANCE;
    dragStartRef.current = null;
    setOffset(0);
    if (shouldClose) onClose();
  };

  const handlePost = () => {
    onClose();
    onPost();
  };

  const handleCapture = () => {
    onClose();
    onCapture();
  };

  return createPortal(
    <div
      className={"fixed inset-0 z-[150] flex items-end"}
      data-slot={"feed-create-sheet-layer"}
    >
      <div
        aria-hidden
        data-slot={"feed-create-sheet-backdrop"}
        onClick={onClose}
        className={
          "bg-media-scrim/60 absolute inset-0 motion-safe:animate-[gn-fade-in_160ms_ease-out]"
        }
      />
      <div
        ref={dialogRef}
        role={"dialog"}
        aria-modal={"true"}
        aria-label={t("feed.create.title")}
        data-slot={"feed-create-sheet"}
        className={cn(
          "border-line bg-paper-1 text-foreground relative z-10 w-full rounded-t-2xl border-t shadow-2xl",
        )}
        style={{
          paddingBottom: "env(safe-area-inset-bottom, 0px)",
          transform:
            dragOffset > 0 ? `translateY(${dragOffset}px)` : undefined,
          transition: dragStartRef.current == null ? "transform 180ms ease-out" : undefined,
        }}
        onTouchStart={(event) => startDrag(event.touches[0]?.clientY)}
        onTouchMove={(event) => moveDrag(event.touches[0]?.clientY)}
        onTouchEnd={finishDrag}
        onTouchCancel={finishDrag}
        onPointerDown={(event) => {
          if (event.pointerType === "touch") return;
          startDrag(event.clientY);
        }}
        onPointerMove={(event) => {
          if (event.pointerType === "touch") return;
          if (dragStartRef.current == null) return;
          moveDrag(event.clientY);
        }}
        onPointerUp={(event) => {
          if (event.pointerType === "touch") return;
          finishDrag();
        }}
        onPointerCancel={(event) => {
          if (event.pointerType === "touch") return;
          finishDrag();
        }}
      >
        <span
          aria-hidden
          className={"bg-line-strong mx-auto mt-2 block h-1 w-9 rounded-full"}
        />
        <div className={"flex flex-col py-1"}>
          <CreateOption
            slot={"feed-create-option-post"}
            icon={<IconPencil size={20} aria-hidden />}
            title={t("feed.create.post")}
            onClick={handlePost}
          />
          <CreateOption
            slot={"feed-create-option-capture"}
            icon={<IconPhoto size={20} aria-hidden />}
            title={t("feed.create.capture")}
            onClick={handleCapture}
          />
          <CreateOption
            slot={"feed-create-option-node-dash"}
            icon={<IconStar size={20} aria-hidden />}
            title={t("feed.create.nodeDash")}
            onClick={() => {
              onClose();
              onNodeDash();
            }}
          />
          <CreateOption
            slot={"feed-create-option-camera"}
            icon={<IconCamera size={20} aria-hidden />}
            title={t("feed.create.camera")}
            onClick={() => cameraInputRef.current?.click()}
          />
        </div>
        <input
          ref={cameraInputRef}
          data-slot={"feed-create-camera-input"}
          type={"file"}
          accept={"image/*"}
          capture={"environment"}
          className={"hidden"}
          aria-hidden
          tabIndex={-1}
          onChange={(event) => {
            const files = Array.from(event.currentTarget.files ?? []);
            event.currentTarget.value = "";
            if (files.length === 0) return;
            onClose();
            onTakePhoto(files);
          }}
        />
      </div>
    </div>,
    document.body,
  );
}
