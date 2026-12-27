import { useTranslation } from "@repo/locales";
import { IconCards } from "@tabler/icons-react";

/** The deck's name printed at the foot of every card. */
const DailyCardMark = () => {
  const { t } = useTranslation();
  return (
    <span
      aria-hidden
      className={
        "flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide opacity-70"
      }
    >
      <IconCards size={14} />
      {t("daily.cards.title")}
    </span>
  );
};

export { DailyCardMark };
