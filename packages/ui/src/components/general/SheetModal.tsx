import { Drawer } from "@mantine/core";
import { useRef } from "react";
import { cn, ModalComponentProps } from "#@/util";

/** How far (px) the handle has to be dragged down to dismiss the sheet. */
const DISMISS_DRAG_DISTANCE = 64;

/**
 * Bottom sheet that mimics the mobile app's `ion-modal` sheet. It is the `Modal` presenter the web
 * uses below `md` (`mobilePresenters`), so shared modals read as native sheets on a phone browser.
 * Ionic-only props (`breakpoints`...) are accepted and ignored.
 */
const SheetModal = ({
  opened,
  onClose,
  title,
  withCloseButton = true,
  padding,
  p,
  classNames,
  children,
  zIndex,
  keepMounted,
  closeOnClickOutside,
  closeOnEscape,
  trapFocus,
  onExitTransitionEnd,
  onEnterTransitionEnd,
}: ModalComponentProps) => {
  const dragStartY = useRef<number | null>(null);
  const zeroPadding = padding === 0 || p === 0;
  const hasHeader = !!title || withCloseButton;

  return (
    <Drawer.Root
      opened={opened}
      onClose={onClose}
      position="bottom"
      size="auto"
      zIndex={zIndex}
      keepMounted={keepMounted}
      closeOnClickOutside={closeOnClickOutside}
      closeOnEscape={closeOnEscape}
      trapFocus={trapFocus}
      onExitTransitionEnd={onExitTransitionEnd}
      onEnterTransitionEnd={onEnterTransitionEnd}
    >
      <Drawer.Overlay />
      <Drawer.Content
        className={cn(
          "flex max-h-[90dvh] flex-col rounded-t-2xl",
          classNames?.content as string | undefined,
        )}
      >
        <div
          data-slot="sheet-handle"
          aria-hidden
          className="flex shrink-0 touch-none justify-center pb-1 pt-2"
          onPointerDown={(evt) => {
            dragStartY.current = evt.clientY;
            evt.currentTarget.setPointerCapture(evt.pointerId);
          }}
          onPointerUp={(evt) => {
            const start = dragStartY.current;
            dragStartY.current = null;
            if (start != null && evt.clientY - start > DISMISS_DRAG_DISTANCE) {
              onClose();
            }
          }}
          onPointerCancel={() => {
            dragStartY.current = null;
          }}
        >
          <span className="h-1 w-10 rounded-full bg-line" />
        </div>
        {hasHeader && (
          <Drawer.Header className="min-h-0 shrink-0 px-4 py-2">
            {title && <Drawer.Title>{title}</Drawer.Title>}
            {withCloseButton && <Drawer.CloseButton />}
          </Drawer.Header>
        )}
        <Drawer.Body
          className={cn(
            "min-h-0 flex-1 overflow-y-auto",
            zeroPadding ? "p-0" : "px-4 pb-4",
            classNames?.body as string | undefined,
          )}
        >
          {children}
        </Drawer.Body>
      </Drawer.Content>
    </Drawer.Root>
  );
};

export { SheetModal };
