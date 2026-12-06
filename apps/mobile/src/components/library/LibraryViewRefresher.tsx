import { IonRefresher, IonRefresherContent } from "@ionic/react";
import { useQueryClient } from "@tanstack/react-query";
import { invalidateLibraryContentQueries } from "@repo/ui";

interface Props {
  userId: string;
  collectionId?: string;
}

const LibraryViewRefresher = ({ collectionId }: Props) => {
  const queryClient = useQueryClient();

  return (
    <IonRefresher
      slot={"fixed"}
      onIonRefresh={async (evt) => {
        await invalidateLibraryContentQueries(queryClient);

        if (collectionId) {
          await queryClient.invalidateQueries({
            queryKey: ["collection", collectionId],
          });
        }

        evt.detail.complete();
      }}
    >
      <IonRefresherContent />
    </IonRefresher>
  );
};

export { LibraryViewRefresher };
