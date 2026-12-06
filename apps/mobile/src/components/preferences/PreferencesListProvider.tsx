import { IonItem, IonSelect, IonSelectOption } from "@ionic/react";
import { Browser } from "@capacitor/browser";
import { Capacitor } from "@capacitor/core";
import {
  PreferencesListContext,
  type PreferencesListContextValue,
} from "@repo/ui";
import type { PropsWithChildren } from "react";
import { getTabAwareHref } from "@/util/getTabAwareHref";

const value: PreferencesListContextValue = {
  Shell: ({ href, onClick, modal, children }) => (
    <IonItem
      button={href != undefined || onClick != undefined}
      routerLink={href}
      onClick={onClick}
      detail={false}
      lines="full"
    >
      {modal}
      {children}
    </IonItem>
  ),
  Select: ({ ariaLabel, value, options, onChange }) => (
    <IonSelect
      aria-label={ariaLabel}
      interface="popover"
      className="w-auto min-h-11 max-w-[55%] shrink-0 text-sm"
      value={value}
      onIonChange={(evt) => onChange(evt.detail.value as string)}
    >
      {options.map((option) => (
        <IonSelectOption key={option.value} value={option.value}>
          {option.label}
        </IonSelectOption>
      ))}
    </IonSelect>
  ),
  resolveHref: getTabAwareHref,
  isNativePlatform: Capacitor.isNativePlatform(),
  openExternal: Capacitor.isNativePlatform()
    ? async (url) => {
        await Browser.open({ url });
      }
    : undefined,
};

/** Plugs the Ionic row shell, select, tab-aware hrefs and native browser into the shared list. */
export const PreferencesListProvider = ({ children }: PropsWithChildren) => (
  <PreferencesListContext.Provider value={value}>
    {children}
  </PreferencesListContext.Provider>
);
