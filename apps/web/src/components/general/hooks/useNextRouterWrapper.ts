import { useRouter } from "next/router";
import { RouterHookProps } from "@repo/ui";
import { useMemo } from "react";

/**
 * Removes the leading locale segment. Only a whole segment counts: a profile
 * address such as `/enzo` starts with `/en` but carries no locale.
 */
function stripLocale(path: string, locale: string | undefined) {
  const prefix = `/${locale}`;
  if (!locale || !path.startsWith(prefix)) return path;

  const rest = path.slice(prefix.length);
  if (rest === "") return "/";
  if (rest.startsWith("/")) return rest;
  return /^[?#]/.test(rest) ? `/${rest}` : path;
}

export function useNextRouterWrapper(): RouterHookProps {
  const nextRouter = useRouter();

  const pathname = useMemo(
    () => stripLocale(nextRouter.asPath, nextRouter.locale).split("?")[0],
    [nextRouter.asPath, nextRouter.locale],
  );

  const query = useMemo(
    () => new URLSearchParams(nextRouter.asPath.split("?")[1]?.split("#")[0]),
    [nextRouter.asPath],
  );

  // Keep the full path (including the query) so sign-in can return the user to
  // the same surface, but strip the locale segment the app hides from routes.
  const asPath = useMemo(
    () => stripLocale(nextRouter.asPath, nextRouter.locale),
    [nextRouter.asPath, nextRouter.locale],
  );

  return {
    pathname,
    asPath,
    back: nextRouter.back,
    push: async (route, options) => {
      const targetMethod = options?.replace
        ? nextRouter.replace
        : nextRouter.push;

      targetMethod(route, undefined, {
        ...options,
        locale: nextRouter.locale,
      }).catch((err) => console.error(err));
    },
    query,
  };
}
