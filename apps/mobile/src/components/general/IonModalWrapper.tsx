import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonModal,
  IonTitle,
  IonToolbar,
} from "@ionic/react";
import { useTranslation } from "@repo/locales";
import { cn, ModalComponentProps } from "@repo/ui";
import { HotkeysProvider } from "@tanstack/react-hotkeys";
import { useId, type CSSProperties } from "react";

/**
 * Ionic only allows a sheet to be dismissed by dragging when the breakpoints
 * include 0. Shared components pass their visible sizes without it, so add it
 * here instead of repeating it at every call site.
 */
export const toSheetBreakpoints = (
  breakpoints?: number[],
): number[] | undefined => {
  if (breakpoints == null || breakpoints.includes(0)) return breakpoints;
  return [0, ...breakpoints];
};

const IonModalWrapper = ({
  opened,
  onClose,
  onDismissed,
  title,
  dialogLabel,
  breakpoints,
  initialBreakpoint,
  onBreakpointChange,
  expandToScroll,
  preventDismiss = false,
  withCloseButton = true,
  padding,
  p,
  classNames,
  children,
}: ModalComponentProps) => {
  const { t } = useTranslation();
  const scopeId = `modal:${useId()}`;
  const zeroPadding = padding === 0 || p === 0;
  const contentStyle = zeroPadding
    ? ({
        "--padding-top": "0px",
        "--padding-bottom": "0px",
        "--padding-start": "0px",
        "--padding-end": "0px",
      } as CSSProperties)
    : undefined;

  return (
    <HotkeysProvider scope={scopeId} exclusive enabled={Boolean(opened)}>
      <IonModal
        isOpen={opened}
        backdropDismiss={!preventDismiss}
        aria-label={dialogLabel ?? title}
        onDidDismiss={() => {
          onClose();
          onDismissed?.();
        }}
        breakpoints={toSheetBreakpoints(breakpoints)}
        initialBreakpoint={initialBreakpoint}
        expandToScroll={expandToScroll}
        onIonBreakpointDidChange={(evt) => {
          if (onBreakpointChange) {
            onBreakpointChange(evt.detail.breakpoint);
          }
        }}
        className={classNames?.content}
      >
        {(title || withCloseButton) && (
          <IonHeader>
            <IonToolbar>
              {title && (
                <IonTitle>
                  {/* IonTitle forces one line; wrap long titles instead of cutting them. */}
                  <span className="line-clamp-2 whitespace-normal leading-tight">
                    {title}
                  </span>
                </IonTitle>
              )}
              {withCloseButton && (
                <IonButtons slot="end">
                  <IonButton
                    onClick={() => {
                      onClose();
                    }}
                  >
                    {t("actions.close")}
                  </IonButton>
                </IonButtons>
              )}
            </IonToolbar>
          </IonHeader>
        )}
        <IonContent
          className={cn(
            "w-full",
            !zeroPadding && "ion-padding",
            classNames?.body,
          )}
          style={contentStyle}
        >
          {children}
        </IonContent>
      </IonModal>
    </HotkeysProvider>
  );
};

export { IonModalWrapper };
