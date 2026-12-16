import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import styles from "./ReviewFeed.module.css";

export interface ReviewListToolbarTab<T extends string = string> {
  value: T;
  label: string;
}

export interface ReviewListToolbarProps<T extends string = string> {
  layout: "web" | "mobile";
  tabs: ReadonlyArray<ReviewListToolbarTab<T>>;
  activeTab: T;
  onTabChange: (tab: T) => void;
  tabsLabel: string;
  right?: ReactNode;
  /** Sticks the toolbar under the app header on the native mobile app only. */
  sticky?: boolean;
  className?: string;
}

function getStickyTop(toolbar: HTMLElement) {
  const page = toolbar.closest<HTMLElement>(".ion-page") ?? document;
  const topbar = page.querySelector<HTMLElement>(
    '[data-slot="review-feed-mobile-topbar"]',
  );
  if (topbar) return topbar.getBoundingClientRect().bottom;

  const headers = Array.from(page.querySelectorAll<HTMLElement>("ion-header"));
  const header = headers.find((item) => {
    const rect = item.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  });
  return header?.getBoundingClientRect().bottom ?? 0;
}

function getScrollTopOffset(toolbar: HTMLElement, headerBottom: number) {
  const ionContent = toolbar.closest("ion-content");
  const scroller =
    ionContent?.shadowRoot?.querySelector<HTMLElement>(".inner-scroll");
  if (!scroller) return 0;
  const scrollerRect = scroller.getBoundingClientRect();
  const paddingTop =
    Number.parseFloat(getComputedStyle(scroller).paddingTop) || 0;
  return Math.round(headerBottom - scrollerRect.top - paddingTop);
}

function useStickyListToolbar(enabled: boolean) {
  const toolbarRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const [stickyTop, setStickyTop] = useState(0);

  useEffect(() => {
    if (!enabled) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reset when the toolbar stops being sticky
      setScrolled(false);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reset when the toolbar stops being sticky
      setStickyTop(0);
      return;
    }
    const toolbar = toolbarRef.current;
    if (!toolbar) return;

    // Matches the dedicated Reviews feed toolbar: stick under the page header
    // and switch to the media scrim once the toolbar reaches it.
    const headerBottom = () => getStickyTop(toolbar);
    const updateOffset = () => {
      const next = getScrollTopOffset(toolbar, headerBottom());
      setStickyTop((previous) => (previous === next ? previous : next));
    };
    const check = () => {
      const rect = toolbar.getBoundingClientRect();
      setScrolled(rect.top <= headerBottom() + 1);
    };
    const onResize = () => {
      updateOffset();
      check();
    };

    updateOffset();
    check();
    const raf = window.requestAnimationFrame(onResize);
    window.addEventListener("scroll", check, { passive: true });
    document.addEventListener("scroll", check, {
      passive: true,
      capture: true,
    });
    window.addEventListener("resize", onResize);

    let observer: IntersectionObserver | undefined;
    const sentinel = sentinelRef.current;
    if (sentinel && typeof IntersectionObserver !== "undefined") {
      const rootMargin = `-${Math.max(0, Math.round(headerBottom()))}px 0px 0px 0px`;
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[entries.length - 1];
          if (entry) setScrolled(!entry.isIntersecting);
        },
        { rootMargin, threshold: 0 },
      );
      observer.observe(sentinel);
    }

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("scroll", check);
      document.removeEventListener("scroll", check, { capture: true });
      window.removeEventListener("resize", onResize);
      observer?.disconnect();
    };
  }, [enabled]);

  return { toolbarRef, sentinelRef, scrolled, stickyTop };
}

export function ReviewListToolbar<T extends string = string>({
  layout,
  tabs,
  activeTab,
  onTabChange,
  tabsLabel,
  right,
  sticky = false,
  className,
}: ReviewListToolbarProps<T>) {
  const { toolbarRef, sentinelRef, scrolled, stickyTop } =
    useStickyListToolbar(sticky);
  const style = sticky
    ? ({
        "--gn-sticky-toolbar-top": `${stickyTop}px`,
      } as CSSProperties)
    : undefined;

  return (
    <>
      {sticky && (
        <div
          ref={sentinelRef}
          aria-hidden
          data-slot={"review-feed-toolbar-sentinel"}
          className={styles.listToolbarSentinel}
        />
      )}
      <div
        ref={toolbarRef}
        className={[styles.listToolbar, className].filter(Boolean).join(" ")}
        data-layout={layout}
        data-sticky={sticky ? "true" : undefined}
        data-scrolled={sticky ? scrolled : undefined}
        data-slot={"review-list-toolbar"}
        style={style}
      >
        <div
          className={styles.listToolbarTabs}
          role={"tablist"}
          aria-label={tabsLabel}
        >
          {tabs.map((tab) => (
            <button
              key={tab.value}
              type={"button"}
              role={"tab"}
              aria-selected={activeTab === tab.value}
              className={styles.listToolbarTab}
              data-tab={tab.value}
              data-active={activeTab === tab.value}
              onClick={() => onTabChange(tab.value)}
            >
              {tab.label}
            </button>
          ))}
        </div>
        {right && <div className={styles.listToolbarRight}>{right}</div>}
      </div>
    </>
  );
}
