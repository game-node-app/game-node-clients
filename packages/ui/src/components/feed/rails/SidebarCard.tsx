import type { ReactNode } from "react";

/** Titled list card of a feed side column. */
export function SidebarCard({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className={"bg-paper-2 border-line rounded-xl border p-4"}>
      <h2 className={"text-foreground m-0 mb-3 text-base font-semibold"}>
        {title}
      </h2>
      <ul className={"m-0 flex list-none flex-col gap-3 p-0"}>{children}</ul>
    </section>
  );
}
