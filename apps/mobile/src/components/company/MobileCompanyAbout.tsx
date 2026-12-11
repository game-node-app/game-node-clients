import { type CSSProperties, useState } from "react";
import { IonModal } from "@ionic/react";
import { IconX } from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import type { CompanyAboutCardProps } from "@repo/ui";

/**
 * Mobile "Sobre" card (design E-M1 / E-M3): four lines and "Ler mais", which
 * opens the description in a bottom sheet with the full IGDB text. The web
 * keeps the in-place expansion of the default card.
 */
export function MobileCompanyAbout({
  description,
  companyName,
}: CompanyAboutCardProps) {
  const { t } = useTranslation();
  const [opened, setOpened] = useState(false);

  return (
    <section
      className="flex w-full flex-col gap-3 overflow-clip rounded-2xl bg-paper-0 p-4"
      data-slot="company-about"
    >
      <h2 className="text-[16px] leading-[normal] font-semibold text-foreground">
        {t("company.about.title")}
      </h2>
      <p
        className="line-clamp-4 text-[14px] leading-[22px] whitespace-pre-line text-dimmed-2"
        data-slot="company-about-text"
      >
        {description}
      </p>
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => setOpened(true)}
          className="text-[13px] font-medium text-brand"
          data-slot="company-about-toggle"
        >
          {t("company.about.readMore")}
        </button>
        <span className="text-right text-[12px] text-dimmed-3">
          {t("company.about.igdbNote")}
        </span>
      </div>

      <IonModal
        isOpen={opened}
        onDidDismiss={() => setOpened(false)}
        initialBreakpoint={0.5}
        breakpoints={[0, 0.5, 1]}
        expandToScroll
        handle={false}
        style={
          {
            "--background": "var(--gn-paper-7)",
            "--border-radius": "20px 20px 0 0",
          } as CSSProperties
        }
        data-slot="company-about-sheet"
      >
        <div className="flex h-full flex-col gap-3 px-4 pt-2.5 pb-8">
          <div className="mx-auto h-1 w-9 shrink-0 rounded-full bg-line" />
          <header className="flex items-center justify-between gap-3">
            <h2 className="min-w-0 truncate text-[17px] leading-[normal] font-semibold text-foreground">
              {t("company.about.sheetTitle", {
                name: companyName ?? "",
              })}
            </h2>
            <button
              type="button"
              aria-label={t("actions.close")}
              onClick={() => setOpened(false)}
              className="flex size-9 shrink-0 items-center justify-center rounded-full bg-paper-8 text-foreground"
            >
              <IconX size={18} aria-hidden />
            </button>
          </header>
          <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto">
            <p className="text-[15px] leading-6 whitespace-pre-line text-dimmed-2">
              {description}
            </p>
            <p className="text-[12px] leading-[normal] text-dimmed-3">
              {t("company.about.igdbNote")}
            </p>
          </div>
        </div>
      </IonModal>
    </section>
  );
}
