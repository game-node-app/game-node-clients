import { useEffect, useId, useRef } from "react";
import { ModalComponentProps } from "#@/util";
import { Modal } from "@mantine/core";
import { HotkeysProvider } from "@tanstack/react-hotkeys";

const MantineModalWrapper = (props: ModalComponentProps) => {
  const {
    breakpoints,
    initialBreakpoint,
    onBreakpointChange,
    expandToScroll,
    preventDismiss,
    onDismissed,
    dialogLabel,
    opened,
    title,
    classNames,
    ...modalProps
  } = props;
  const scopeId = `modal:${useId()}`;

  // Ionic-only props: Mantine would forward them to the DOM as unknown attributes.
  void breakpoints;
  void initialBreakpoint;
  void onBreakpointChange;
  void expandToScroll;
  void preventDismiss;

  const wasOpened = useRef(opened);
  useEffect(() => {
    if (wasOpened.current && !opened) {
      onDismissed?.();
    }
    wasOpened.current = opened;
  }, [opened, onDismissed]);

  const hasHiddenTitle = !title && !!dialogLabel;
  const modalTitle = title ?? dialogLabel;
  const modalClassNames = hasHiddenTitle
    ? {
        ...classNames,
        header: ["sr-only", classNames?.header].filter(Boolean).join(" "),
      }
    : classNames;

  return (
    <HotkeysProvider scope={scopeId} exclusive enabled={Boolean(opened)}>
      <Modal
        {...modalProps}
        opened={opened}
        title={modalTitle}
        classNames={modalClassNames}
      />
    </HotkeysProvider>
  );
};

export { MantineModalWrapper };
