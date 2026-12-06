import {
  createContext,
  PropsWithChildren,
  useContext,
  useEffect,
  useId,
  useMemo,
  useState,
} from "react";

interface TabBarVisibilityActions {
  hide: (ownerId: string) => void;
  show: (ownerId: string) => void;
}

/**
 * The tab bar is shared by every mounted Ionic view, so pages that replace it
 * (importer action/progress/result bars, library selection) register
 * themselves here instead of writing a global class. The bar stays hidden
 * while at least one mounted owner asks for it and reappears once the last one
 * unmounts or asks for it back.
 */
const TabBarVisibilityActionsContext =
  createContext<TabBarVisibilityActions | null>(null);

const TabBarHiddenContext = createContext(false);

export function TabBarVisibilityProvider({ children }: PropsWithChildren) {
  const [hiddenOwnerIds, setHiddenOwnerIds] = useState<Set<string>>(
    () => new Set(),
  );

  const actions = useMemo<TabBarVisibilityActions>(
    () => ({
      hide: (ownerId) =>
        setHiddenOwnerIds((previous) => {
          if (previous.has(ownerId)) return previous;
          const next = new Set(previous);
          next.add(ownerId);
          return next;
        }),
      show: (ownerId) =>
        setHiddenOwnerIds((previous) => {
          if (!previous.has(ownerId)) return previous;
          const next = new Set(previous);
          next.delete(ownerId);
          return next;
        }),
    }),
    [],
  );

  return (
    <TabBarVisibilityActionsContext.Provider value={actions}>
      <TabBarHiddenContext.Provider value={hiddenOwnerIds.size > 0}>
        {children}
      </TabBarHiddenContext.Provider>
    </TabBarVisibilityActionsContext.Provider>
  );
}

/** Whether any mounted page currently replaces the app tab bar. */
export function useTabBarHidden(): boolean {
  return useContext(TabBarHiddenContext);
}

/**
 * Hides the app tab bar while the calling page is mounted and `hidden` is
 * true. A page that stops hiding (or unmounts) automatically releases its
 * slot, so navigating away can never leave the bar stuck hidden.
 */
export function useHideTabBar(hidden: boolean) {
  const actions = useContext(TabBarVisibilityActionsContext);
  const ownerId = useId();

  useEffect(() => {
    if (!actions || !hidden) return;

    actions.hide(ownerId);

    return () => {
      actions.show(ownerId);
    };
  }, [actions, hidden, ownerId]);
}
