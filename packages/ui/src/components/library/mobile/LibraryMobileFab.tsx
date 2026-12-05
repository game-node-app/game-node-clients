import { useDisclosure } from "@mantine/hooks";
import { IconPlus } from "@tabler/icons-react";
import { useTranslation } from "@repo/locales";
import { useOpenGameSearch } from "#@/context";
import { cn, Link } from "#@/util";
import { useLibrary } from "#@/components/library/context/LibraryContext";
import { CollectionCreateOrUpdateModal } from "#@/components/collection/form/modal/CollectionCreateOrUpdateModal";

const FAB_CLASS =
  "fixed right-4 bottom-[calc(88px+env(safe-area-inset-bottom))] z-30 inline-flex h-12 items-center gap-1.5 rounded-full bg-brand px-4 text-sm font-semibold text-brand-filled-text shadow-xl transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus";

export interface LibraryMobileFabProps {
  /** On the collections tab the floating action creates a collection. */
  collectionsTab: boolean;
  className?: string;
}

/**
 * M1/M7 floating action: "Adicionar" opens the add-game search on the games
 * tab and "Nova coleção" opens the existing collection form on the collections
 * tab. Owner only, and never while selecting or reordering.
 */
export function LibraryMobileFab({
  collectionsTab,
  className,
}: LibraryMobileFabProps) {
  const { t } = useTranslation();
  const { isOwner, collectionId } = useLibrary();
  const openGameSearch = useOpenGameSearch();
  const [createOpened, create] = useDisclosure(false);

  if (!isOwner || collectionId != null) return null;

  const classNameWithOverride = cn(FAB_CLASS, className);

  if (collectionsTab) {
    return (
      <>
        <button
          type="button"
          onClick={create.open}
          className={classNameWithOverride}
          data-slot="library-mobile-fab"
        >
          <IconPlus size={18} aria-hidden />
          {t("library.mobile.newCollection")}
        </button>
        <CollectionCreateOrUpdateModal
          opened={createOpened}
          onClose={create.close}
          collectionId={undefined}
        />
      </>
    );
  }

  if (openGameSearch) {
    return (
      <button
        type="button"
        onClick={openGameSearch}
        className={classNameWithOverride}
        data-slot="library-mobile-fab"
      >
        <IconPlus size={18} aria-hidden />
        {t("library.mobile.add")}
      </button>
    );
  }

  return (
    <Link href="/explore" className={classNameWithOverride}>
      <IconPlus size={18} aria-hidden />
      {t("library.mobile.add")}
    </Link>
  );
}
