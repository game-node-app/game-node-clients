import { usePresenter } from "#@/context";
import { createElement } from "react";
import { ImporterWebView } from "./ImporterWebView";

export interface ImporterScreenProps {
  source: string;
}

/**
 * Importer entry point. Apps/themes can replace the whole screen through the
 * `ImporterScreen` presenter (Mobile does); otherwise the Web layout renders.
 */
const ImporterScreen = (props: ImporterScreenProps) => {
  const Override = usePresenter("ImporterScreen");

  return createElement(Override ?? ImporterWebView, props);
};

export { ImporterScreen };
