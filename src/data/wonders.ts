/**
 * The Seven Wonders (plus the Great Pyramid, the honorary eighth).
 *
 * Only facts that can be pointed at a source live here: the name, where it is,
 * a two-line description, the nearest city/airport, and one link whose domain
 * and page title were opened and checked by hand. No prices, timings, ratings
 * or "live" claims, and no season field until a sourced one exists.
 *
 * Photos come straight from the supplied Unsplash/Pexels set; each entry keeps
 * its photographer, source link and licence exactly as given in credits.json.
 * Nothing is renamed, recoloured or generated here.
 */

export type WonderImage = {
  src: string;
  altKey: string;
  photographer: string;
  sourceName: "Unsplash" | "Pexels" | "AI-generated";
  sourceUrl: string;
  licence: string;
  licenceUrl: string;
  /** True for an image a model produced and the site owner supplied. */
  generated?: boolean;
};

export type Wonder = {
  slug: string;
  nameKey: string;
  placeKey: string;
  blurbKey: string;
  reachKey: string;
  link: {
    url: string;
    /** Caption for the link, e.g. the exact UNESCO listing title. */
    labelKey: string;
  };
  /** Existing destination guide this wonder already has on the site. */
  destinationSlug?: string;
  /** Shown as "honorary eighth wonder" on the Great Pyramid only. */
  honorary?: boolean;
  image: WonderImage;
};

export const WONDERS: Wonder[] = [
  {
    slug: "taj-mahal",
    nameKey: "wonders.tajMahal.name",
    placeKey: "wonders.tajMahal.place",
    blurbKey: "wonders.tajMahal.blurb",
    reachKey: "wonders.tajMahal.reach",
    link: {
      url: "https://whc.unesco.org/en/list/252/",
      labelKey: "wonders.listing.tajMahal",
    },
    destinationSlug: "agra",
    image: {
      src: "/wonders/taj-mahal-4k.jpg",
      altKey: "wonders.tajMahal.alt",
      photographer: "AI-generated image",
      sourceName: "AI-generated",
      sourceUrl: "",
      licence: "AI-generated image",
      licenceUrl: "",
      generated: true,
    },
  },
  {
    slug: "great-wall-of-china",
    nameKey: "wonders.greatWall.name",
    placeKey: "wonders.greatWall.place",
    blurbKey: "wonders.greatWall.blurb",
    reachKey: "wonders.greatWall.reach",
    link: {
      url: "https://whc.unesco.org/en/list/438/",
      labelKey: "wonders.listing.greatWall",
    },
    image: {
      src: "/wonders/great-wall-of-china.jpg",
      altKey: "wonders.greatWall.alt",
      photographer: "Colgin Hydekou",
      sourceName: "Unsplash",
      sourceUrl: "https://unsplash.com/photos/a-view-of-the-great-wall-of-china-6FlQ6-F20Nk",
      licence: "Unsplash License",
      licenceUrl: "https://unsplash.com/license",
    },
  },
  {
    slug: "petra",
    nameKey: "wonders.petra.name",
    placeKey: "wonders.petra.place",
    blurbKey: "wonders.petra.blurb",
    reachKey: "wonders.petra.reach",
    link: {
      url: "https://whc.unesco.org/en/list/326/",
      labelKey: "wonders.listing.petra",
    },
    image: {
      src: "/wonders/petra.jpg",
      altKey: "wonders.petra.alt",
      photographer: "Mert Çelik",
      sourceName: "Pexels",
      sourceUrl: "https://www.pexels.com/photo/al-khazneh-treasury-in-petra-jordan-36283914/",
      licence: "Pexels License",
      licenceUrl: "https://www.pexels.com/license/",
    },
  },
  {
    slug: "christ-the-redeemer",
    nameKey: "wonders.christ.name",
    placeKey: "wonders.christ.place",
    blurbKey: "wonders.christ.blurb",
    reachKey: "wonders.christ.reach",
    link: {
      url: "https://whc.unesco.org/en/list/1100/",
      labelKey: "wonders.listing.christ",
    },
    image: {
      src: "/wonders/christ-the-redeemer.jpg",
      altKey: "wonders.christ.alt",
      photographer: "Anderson Alves",
      sourceName: "Pexels",
      sourceUrl: "https://www.pexels.com/photo/christ-the-redeemer-statue-in-rio-de-janeiro-40046985/",
      licence: "Pexels License",
      licenceUrl: "https://www.pexels.com/license/",
    },
  },
  {
    slug: "machu-picchu",
    nameKey: "wonders.machuPicchu.name",
    placeKey: "wonders.machuPicchu.place",
    blurbKey: "wonders.machuPicchu.blurb",
    reachKey: "wonders.machuPicchu.reach",
    link: {
      url: "https://whc.unesco.org/en/list/274/",
      labelKey: "wonders.listing.machuPicchu",
    },
    image: {
      src: "/wonders/machu-picchu.jpg",
      altKey: "wonders.machuPicchu.alt",
      photographer: "Luiz Felipe S. C.",
      sourceName: "Unsplash",
      sourceUrl: "https://unsplash.com/photos/ancient-inca-citadel-of-machu-picchu-in-peru-PuPxCwJwzoI",
      licence: "Unsplash License",
      licenceUrl: "https://unsplash.com/license",
    },
  },
  {
    slug: "chichen-itza",
    nameKey: "wonders.chichenItza.name",
    placeKey: "wonders.chichenItza.place",
    blurbKey: "wonders.chichenItza.blurb",
    reachKey: "wonders.chichenItza.reach",
    link: {
      url: "https://whc.unesco.org/en/list/483/",
      labelKey: "wonders.listing.chichenItza",
    },
    image: {
      src: "/wonders/chichen-itza.jpg",
      altKey: "wonders.chichenItza.alt",
      photographer: "Srini Somanchi",
      sourceName: "Unsplash",
      sourceUrl: "https://unsplash.com/photos/a-large-pyramid-sitting-in-the-middle-of-a-lush-green-field-ccMNkI7j97k",
      licence: "Unsplash License",
      licenceUrl: "https://unsplash.com/license",
    },
  },
  {
    slug: "colosseum",
    nameKey: "wonders.colosseum.name",
    placeKey: "wonders.colosseum.place",
    blurbKey: "wonders.colosseum.blurb",
    reachKey: "wonders.colosseum.reach",
    link: {
      url: "https://whc.unesco.org/en/list/91/",
      labelKey: "wonders.listing.colosseum",
    },
    image: {
      src: "/wonders/colosseum.jpg",
      altKey: "wonders.colosseum.alt",
      photographer: "Gary Walker-Jones",
      sourceName: "Unsplash",
      sourceUrl: "https://unsplash.com/photos/4RCEZ0DSd88",
      licence: "Unsplash License",
      licenceUrl: "https://unsplash.com/license",
    },
  },
  {
    slug: "great-pyramid-of-giza",
    nameKey: "wonders.giza.name",
    placeKey: "wonders.giza.place",
    blurbKey: "wonders.giza.blurb",
    reachKey: "wonders.giza.reach",
    link: {
      url: "https://whc.unesco.org/en/list/86/",
      labelKey: "wonders.listing.giza",
    },
    honorary: true,
    image: {
      src: "/wonders/great-pyramid-of-giza.jpg",
      altKey: "wonders.giza.alt",
      photographer: "Artfox Photography",
      sourceName: "Unsplash",
      sourceUrl: "https://unsplash.com/photos/the-pyramids-of-giza-are-seen-in-the-distance-S066vM8eWa4",
      licence: "Unsplash License",
      licenceUrl: "https://unsplash.com/license",
    },
  },
];

export function wonderBySlug(slug: string): Wonder | undefined {
  return WONDERS.find((wonder) => wonder.slug === slug);
}

/** Roman numerals I–VIII, used as the card's decorative plate. */
export const WONDER_NUMERALS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];
