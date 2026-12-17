import { useId, useRef, type KeyboardEvent, type ReactNode } from "react";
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
  /** DOM id of the tabpanel controlled by the tabs. */
  panelId?: string;
  right?: ReactNode;
  className?: string;
}

export function getReviewListToolbarTabId(panelId: string, tab: string) {
  return `${panelId}-tab-${tab}`;
}

export function ReviewListToolbar<T extends string = string>({
  layout,
  tabs,
  activeTab,
  onTabChange,
  tabsLabel,
  panelId,
  right,
  className,
}: ReviewListToolbarProps<T>) {
  const generatedId = useId();
  const resolvedPanelId = panelId ?? `${generatedId}-panel`;
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const activeIndex = tabs.findIndex((tab) => tab.value === activeTab);

  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") {
      nextIndex = (index + 1) % tabs.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (index - 1 + tabs.length) % tabs.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = tabs.length - 1;
    }
    if (nextIndex == null) return;
    event.preventDefault();
    const nextTab = tabs[nextIndex];
    if (!nextTab) return;
    onTabChange(nextTab.value);
    tabRefs.current[nextIndex]?.focus();
  };

  return (
    <div
      className={[styles.listToolbar, className].filter(Boolean).join(" ")}
      data-layout={layout}
      data-slot={"review-list-toolbar"}
    >
      <div
        className={styles.listToolbarTabs}
        role={"tablist"}
        aria-label={tabsLabel}
      >
        {tabs.map((tab, index) => {
          const selected = activeTab === tab.value;
          return (
            <button
              key={tab.value}
              ref={(node) => {
                tabRefs.current[index] = node;
              }}
              id={getReviewListToolbarTabId(resolvedPanelId, tab.value)}
              type={"button"}
              role={"tab"}
              aria-selected={selected}
              aria-controls={resolvedPanelId}
              tabIndex={
                selected || (activeIndex === -1 && index === 0) ? 0 : -1
              }
              className={styles.listToolbarTab}
              data-tab={tab.value}
              data-active={selected}
              onClick={() => onTabChange(tab.value)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      {right && <div className={styles.listToolbarRight}>{right}</div>}
    </div>
  );
}
