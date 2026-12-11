import { type CSSProperties, useState } from "react";
import { IonActionSheet } from "@ionic/react";
import { IconBrandTelegram, IconDots } from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import {
  MEDIA_CHIP_CLASS,
  useCompanyShare,
  type CompanyHeroActionsProps,
} from "@repo/ui";

export interface MobileMediaShareActionsProps {
  /** Title shared with the link (company or franchise name). */
  name: string;
  canonicalPath: string;
}

/** Chips of the loading state (design E-M5), matching the real actions. */
export function MobileMediaShareActionsLoading() {
  return (
    <div className="flex items-center gap-2" aria-hidden>
      <span className={`${MEDIA_CHIP_CLASS} opacity-60`}>
        <IconBrandTelegram size={20} />
      </span>
      <span className={`${MEDIA_CHIP_CLASS} opacity-60`}>
        <IconDots size={20} />
      </span>
    </div>
  );
}

/**
 * Shared actions of the company and franchise pages in the app's floating
 * media header (design E-M1 / E-M4): the share chip opens the native sheet, the
 * dots open the action sheet with "Compartilhar", "Copiar link" and "Cancelar".
 */
export function MobileMediaShareActions({
  name,
  canonicalPath,
}: MobileMediaShareActionsProps) {
  const { t } = useTranslation();
  const { copyLink, share } = useCompanyShare(name, canonicalPath);
  const [opened, setOpened] = useState(false);

  return (
    <div className="flex items-center gap-2" data-slot="company-hero-actions">
      <button
        type="button"
        aria-label={t("company.share.share")}
        className={MEDIA_CHIP_CLASS}
        onClick={() => void share()}
        data-slot="company-hero-share"
      >
        <IconBrandTelegram size={20} aria-hidden />
      </button>
      <button
        type="button"
        aria-label={t("company.hero.moreActions")}
        className={MEDIA_CHIP_CLASS}
        onClick={() => setOpened(true)}
        data-slot="company-hero-more"
      >
        <IconDots size={20} aria-hidden />
      </button>

      <IonActionSheet
        // The grouped sheet of the design is the iOS presentation.
        mode="ios"
        // White text on the raised surface, like the design's action list.
        style={
          {
            "--background": "var(--gn-paper-0)",
            "--button-background": "var(--gn-paper-0)",
            "--button-color": "var(--gn-text)",
            "--color": "var(--gn-text)",
          } as CSSProperties
        }
        isOpen={opened}
        onDidDismiss={() => setOpened(false)}
        buttons={[
          {
            text: t("company.share.share"),
            handler: () => {
              void share();
            },
          },
          {
            text: t("company.share.copyLink"),
            handler: () => {
              void copyLink();
            },
          },
          {
            text: t("actions.cancel"),
            role: "cancel",
          },
        ]}
      />
    </div>
  );
}

/** Mobile presenter of the company hero's share actions. */
export function MobileCompanyHeroActions({
  company,
  canonicalPath,
}: CompanyHeroActionsProps) {
  return (
    <MobileMediaShareActions
      name={company.name}
      canonicalPath={canonicalPath}
    />
  );
}
