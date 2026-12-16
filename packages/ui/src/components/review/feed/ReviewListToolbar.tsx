import type { ReactNode, Ref } from "react";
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
  scrolled?: boolean;
  toolbarRef?: Ref<HTMLDivElement>;
  className?: string;
}

export function ReviewListToolbar<T extends string = string>({
  layout,
  tabs,
  activeTab,
  onTabChange,
  tabsLabel,
  right,
  scrolled = false,
  toolbarRef,
  className,
}: ReviewListToolbarProps<T>) {
  return (
    <div
      ref={toolbarRef}
      className={[styles.listToolbar, className].filter(Boolean).join(" ")}
      data-layout={layout}
      data-scrolled={layout === "mobile" ? scrolled : undefined}
      data-slot={"review-list-toolbar"}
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
  );
}
