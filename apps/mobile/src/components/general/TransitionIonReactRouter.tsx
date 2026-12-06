import { IonReactRouter } from "@ionic/react-router";
import { startTransition } from "react";

type History = IonReactRouter["history"];
type Listener = Parameters<History["listen"]>[0];

/**
 * `IonReactRouter` whose navigations render as React transitions.
 *
 * Ionic's router and react-router set their state from history listeners. A tap (link, tab, back
 * button) or a `popstate` is a discrete event, so React rendered the whole next page inside it as
 * one long task, and the tap's own feedback waited for it. As a transition, React renders the page
 * in slices between frames. Both routers' listeners run in it, so they still commit together.
 */
export class TransitionIonReactRouter extends IonReactRouter {
  constructor(props: ConstructorParameters<typeof IonReactRouter>[0]) {
    super(props);
    // react-router's <Router> subscribes when it first renders, after this.
    const listen = this.history.listen.bind(this.history);
    this.history.listen = (listener: Listener) =>
      listen((...args: Parameters<Listener>) =>
        startTransition(() => listener(...args)),
      );
  }

  override handleHistoryChange(
    ...args: Parameters<IonReactRouter["handleHistoryChange"]>
  ) {
    startTransition(() => super.handleHistoryChange(...args));
  }
}
