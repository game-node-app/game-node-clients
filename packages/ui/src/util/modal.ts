import { PropsWithChildren } from "react";
import { ModalProps } from "@mantine/core";
import { MantineModalWrapper } from "#@/components/general/MantineModalWrapper.tsx";
import { buildPresenterComponent } from "#@/context";

export interface ModalComponentProps extends PropsWithChildren<ModalProps> {
  title?: string;
  /**
   * Accessible name for dialogs that render their own visible heading instead
   * of using the presenter's `title`.
   */
  dialogLabel?: string;
  /** Called once the modal finishes closing after `opened` becomes `false`. */
  onDismissed?: () => void;
  /**
   * Only valid for "ion-modal": blocks the backdrop tap and the hardware back
   * button. On the web use `closeOnEscape` and `closeOnClickOutside`.
   */
  preventDismiss?: boolean;
  /**
   * Only valid for "ion-modal".
   */
  breakpoints?: number[];
  /**
   * Only valid for "ion-modal".
   * Mandatory if 'breakpoints' is provided.
   */
  initialBreakpoint?: number;
  /**
   * Only valid for "ion-modal".
   * @param breakpoint
   */
  onBreakpointChange?: (breakpoint: number) => void;
  /**
   * Only valid for "ion-modal".
   * @see https://ionicframework.com/docs/api/modal#scrolling-content-at-all-breakpoints
   * @param expandToScroll
   */
  expandToScroll?: boolean;
}

export const Modal = buildPresenterComponent("Modal", MantineModalWrapper);
