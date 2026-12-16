import { ModalComponentProps } from "#@/util";
import { Modal } from "@mantine/core";
import { HotkeysProvider } from "@tanstack/react-hotkeys";
import { useId } from "react";

const MantineModalWrapper = (props: ModalComponentProps) => {
  const {
    breakpoints,
    initialBreakpoint,
    onBreakpointChange,
    expandToScroll,
    ...modalProps
  } = props;
  const scopeId = `modal:${useId()}`;

  // Ionic-only props: Mantine would forward them to the DOM as unknown attributes.
  void breakpoints;
  void initialBreakpoint;
  void onBreakpointChange;
  void expandToScroll;

  return (
    <HotkeysProvider
      scope={scopeId}
      exclusive
      enabled={Boolean(modalProps.opened)}
    >
      <Modal {...modalProps} title={props.title} />
    </HotkeysProvider>
  );
};

export { MantineModalWrapper };
