import { useOnMobile } from "#@/components/general/hooks/useOnMobile";
import {
  getSafeSizedImageUrl,
  ImageSize,
} from "#@/components/game/util/getSizedImageUrl";
import { Modal } from "#@/util";
import { BaseModalProps } from "#@/util/types/modal-props";
import { Carousel } from "@mantine/carousel";
import { Image } from "@mantine/core";

interface Props extends BaseModalProps {
  /** Single image to show (kept for compatibility with existing callers). */
  imageSrc?: string;
  /** Image gallery; takes precedence over `imageSrc` when provided. */
  images?: string[];
  /** Slide the gallery opens on. */
  initialIndex?: number;
}

/**
 * Full-size game image viewer: one image, or a swipeable carousel of the game's
 * screenshots.
 */
const GameInfoImageCarouselModal = ({
  imageSrc,
  images,
  initialIndex = 0,
  onClose,
  opened,
}: Props) => {
  const onMobile = useOnMobile();
  const gallery =
    images && images.length > 0 ? images : imageSrc ? [imageSrc] : [];

  return (
    <Modal
      onClose={onClose}
      opened={opened}
      centered
      size={onMobile ? "100%" : "70%"}
      p={0}
      withCloseButton={false}
      breakpoints={[0, 0.5, 0.75, 1]}
      initialBreakpoint={0.75}
    >
      {gallery.length > 1 ? (
        <Carousel
          initialSlide={initialIndex}
          withIndicators
          emblaOptions={{ loop: true }}
          slideSize={"100%"}
          height={"fit-content"}
        >
          {gallery.map((image, index) => (
            <Carousel.Slide key={`screenshot-${index}`}>
              <Image
                src={getSafeSizedImageUrl(image, ImageSize.FULL_HD)}
                width={"100%"}
                alt={`Game image ${index + 1}`}
              />
            </Carousel.Slide>
          ))}
        </Carousel>
      ) : (
        <Image
          src={getSafeSizedImageUrl(gallery[0], ImageSize.FULL_HD)}
          width={"100%"}
          alt={"Game image"}
        />
      )}
    </Modal>
  );
};

export { GameInfoImageCarouselModal };
