/** Fills the card behind its text, darkened so the media ink stays readable. */
const CardBackdrop = ({ src }: { src: string }) => (
  <span aria-hidden className={"pointer-events-none absolute inset-0 -z-10"}>
    <img src={src} alt={""} className={"h-full w-full object-cover"} />
    <span className={"absolute inset-0 bg-media-scrim/70"} />
  </span>
);

export { CardBackdrop };
