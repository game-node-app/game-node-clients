import { createElement } from "react";

/**
 * Ionic's touch ripple. It is a custom element, so the mobile app (which registers Ionic's web
 * components) gets the ripple while the web renders an empty, inert tag. Pair it with the
 * `ion-activatable relative` classes on the parent.
 */
export const RippleEffect = ({ className }: { className?: string }) =>
  createElement("ion-ripple-effect", { class: className });
