import { Redirect } from "react-router-dom";
import { getTabAwareHref } from "@/util/getTabAwareHref";

interface Props {
  userId: string;
}

/**
 * The old collections route opened the collection list outside the library
 * screen. The mobile layout now owns that tab, so the route keeps working by
 * opening the library with `tab=collections`.
 */
const LibraryCollectionsPage = ({ userId }: Props) => {
  return (
    <Redirect to={getTabAwareHref(`/library/${userId}?tab=collections`)} />
  );
};

export default LibraryCollectionsPage;
