"use no memo";
import type { ComponentPropsWithRef, MouseEvent } from "react";
import { useHistory } from "react-router-dom";
import { getTabAwareHref } from "@/util/getTabAwareHref";

interface Props extends ComponentPropsWithRef<"a"> {
  href: string;
  replace?: boolean;
  /** App-wide route outside the tab prefix (e.g. the auth screen). */
  absolute?: boolean;
}

const isModifiedEvent = (event: MouseEvent) =>
  event.metaKey || event.altKey || event.ctrlKey || event.shiftKey;

/** `/a/b?c#d` as the location parts `history.createHref` takes. */
function parsePath(path: string) {
  const hashIndex = path.indexOf("#");
  const hash = hashIndex >= 0 ? path.slice(hashIndex) : "";
  const rest = hashIndex >= 0 ? path.slice(0, hashIndex) : path;
  const searchIndex = rest.indexOf("?");
  return {
    pathname: searchIndex >= 0 ? rest.slice(0, searchIndex) : rest,
    search: searchIndex >= 0 ? rest.slice(searchIndex) : "",
    hash,
  };
}

/**
 * react-router's `<Link>` behaviour (client-side navigation on a plain left
 * click, `replace` for the current URL) built on the history object alone.
 *
 * `<Link>` subscribes to the router location, which changes on every
 * navigation. React 19 pushes that change through `FreezeWhenInactive` into
 * every page Ionic keeps mounted, so each navigation re-rendered every link of
 * every tab (hundreds) a few times. The history object never changes, and the
 * current location is read when the link is clicked.
 */
export function LinkWrapper({
  href,
  replace,
  absolute,
  onClick,
  target,
  ...rest
}: Props) {
  const history = useHistory();
  const to = absolute ? href : getTabAwareHref(href);

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    try {
      onClick?.(event);
    } catch (error) {
      event.preventDefault();
      throw error;
    }

    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      (target && target !== "_self") ||
      isModifiedEvent(event)
    ) {
      return;
    }

    event.preventDefault();
    const { pathname, search, hash } = history.location;
    if (replace || `${pathname}${search}${hash}` === to) {
      history.replace(to);
    } else {
      history.push(to);
    }
  };

  return (
    <a
      {...rest}
      target={target}
      href={history.createHref(parsePath(to))}
      onClick={handleClick}
    />
  );
}
