import { ListEmptyState } from "#@/components/general/ListEmptyState";
import { useUserId } from "#@/components/auth/hooks/useUserId";
import { Link } from "#@/util";
import { Button } from "@mantine/core";
import { useTranslation } from "@repo/locales";
import { IconTrophy } from "@tabler/icons-react";

interface Props {
  userId: string;
}

/**
 * Empty obtained-achievements list. Achievements come from connected platforms, so the owner is
 * pointed to their connections; visitors get no action.
 */
const JournalAchievementsEmpty = ({ userId }: Props) => {
  const { t } = useTranslation();
  const isOwn = useUserId() === userId;

  return (
    <ListEmptyState
      icon={<IconTrophy size={28} />}
      title={t("journal.achievements.emptyTitle")}
      description={
        isOwn
          ? t("journal.achievements.emptyDescriptionOwn")
          : t("journal.achievements.emptyDescription")
      }
      action={
        isOwn ? (
          <Link href="/preferences/connections">
            <Button radius="xl">{t("journal.achievements.emptyAction")}</Button>
          </Link>
        ) : undefined
      }
    />
  );
};

export { JournalAchievementsEmpty };
