import { VisuallyHidden } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { IconCheck, IconMinus } from "@tabler/icons-react";
import styles from "./Desktop.module.css";

type Props = { supported: boolean };

/** Table cell that says if one system has something. */
export const SystemSupport = ({ supported }: Props) => {
  const { t } = useTranslation();
  const Icon = supported ? IconCheck : IconMinus;

  return (
    <td className={supported ? styles.supported : styles.unsupported}>
      <Icon size={24} aria-hidden />
      <VisuallyHidden>
        {t(supported ? "desktop.stores.yes" : "desktop.stores.no")}
      </VisuallyHidden>
    </td>
  );
};
