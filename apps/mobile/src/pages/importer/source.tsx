import { MobileImporterPage } from "@/components/importer/mobile/MobileImporterScreen";

interface Props {
  source: string;
}

const ImporterBySourcePage = ({ source }: Props) => {
  return <MobileImporterPage source={source} />;
};

export default ImporterBySourcePage;
