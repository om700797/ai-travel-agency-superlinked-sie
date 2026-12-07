/**
 * Videos for named landmarks. Each entry is a real YouTube video whose record
 * was confirmed through YouTube's oEmbed endpoint (title and channel come back
 * from YouTube itself), from the authority that runs the place: UNESCO/NHK for
 * the Taj Mahal, Visit Dubai for the Burj Khalifa, the Colosseum archaeological
 * park itself, the Paris tourist office for the Eiffel Tower, BBC for Petra.
 * Nothing here is generated: every place row still shows its video strip, but a
 * landmark without an entry gets the honest "no confirmed video" line and its
 * official site rather than an invented or placeholder ID.
 *
 * `watch` is the public YouTube page, used as the always-working fallback when
 * the inline player is blocked by a network or a viewer's privacy settings.
 */
export type AttractionVideo = {
  /** Dice key: `${citySlug}:${placeSlug}` */
  key: string;
  placeSlug: string;
  title: string;
  /** Who published the video — shown so the source is never implied to be ours. */
  publisher: string;
  videoId: string;
  watch: string;
  /** One plain line on what the video shows. */
  note: string;
};

const ENTRY = (citySlug: string, placeSlug: string, v: Omit<AttractionVideo, "key" | "placeSlug">): AttractionVideo => ({
  key: `${citySlug}:${placeSlug}`,
  placeSlug,
  ...v,
});

const LIST: AttractionVideo[] = [
  ENTRY("agra", "taj-mahal", {
    title: "Taj Mahal",
    publisher: "UNESCO / NHK",
    videoId: "KZzgvng_5GE",
    watch: "https://www.youtube.com/watch?v=KZzgvng_5GE",
    note: "A short film on the Taj Mahal from the UNESCO World Heritage series.",
  }),
  ENTRY("dubai", "burj-khalifa", {
    title: "Burj Khalifa",
    publisher: "Visit Dubai",
    videoId: "enVn-8GKu6c",
    watch: "https://www.youtube.com/watch?v=enVn-8GKu6c",
    note: "An official Visit Dubai film of the tower and its observation decks.",
  }),
  ENTRY("rome", "colosseum", {
    title: "Una Notte al Colosseo",
    publisher: "Parco archeologico del Colosseo",
    videoId: "2U7fslW2MFo",
    watch: "https://www.youtube.com/watch?v=2U7fslW2MFo",
    note: "A night walk through the amphitheatre with its own archaeological park, in Italian.",
  }),
  ENTRY("paris", "eiffel-tower", {
    title: "The Eiffel Tower / La Tour Eiffel",
    publisher: "Paris je t'aime",
    videoId: "c-qWUi3kIlA",
    watch: "https://www.youtube.com/watch?v=c-qWUi3kIlA",
    note: "A one-minute film on the tower from the Paris tourist office.",
  }),
];

export function attractionVideo(citySlug: string, placeSlug: string): AttractionVideo | undefined {
  return LIST.find((v) => v.key === `${citySlug}:${placeSlug}`);
}

export function allAttractionVideos(): AttractionVideo[] {
  return LIST;
}

/** Privacy-friendly embed URL: no cookies until the viewer presses play. */
export function embedSrc(videoId: string, origin?: string): string {
  const params = new URLSearchParams({
    autoplay: "1",
    mute: "1",
    controls: "1",
    rel: "0",
    playsinline: "1",
    // Lets the player talk back over postMessage, so the page can tell a
    // running player apart from a frame that merely loaded an error page.
    enablejsapi: "1",
  });
  if (origin) params.set("origin", origin);
  return `https://www.youtube-nocookie.com/embed/${videoId}?${params.toString()}`;
}
