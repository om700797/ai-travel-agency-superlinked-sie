/* Real pixel ratios (width / height) of the photographs in public/stock-v3,
   measured from the files themselves. A hero frame takes the ratio of its own
   photo, so `object-fit: cover` fills the frame exactly and cuts nothing off. */
export const HERO_ASPECT: Record<string, number> = {
  "/stock-v3/airport-business.jpg": 1.4971,
  "/stock-v3/andaman-beach.jpg": 1.4997,
  "/stock-v3/badrinath-temple.jpg": 1.3333,
  "/stock-v3/bali-temple.jpg": 1.5032,
  "/stock-v3/bangkok-temple.jpg": 1.6285,
  "/stock-v3/bhutan-tiger.jpg": 1.3333,
  "/stock-v3/dal-lake.jpg": 1.4798,
  "/stock-v3/dubai-marina.jpg": 1.3333,
  "/stock-v3/dubai-skyline.jpg": 1.4997,
  "/stock-v3/ellora-caves.jpg": 1.3333,
  "/stock-v3/family-trip.jpg": 1.4997,
  "/stock-v3/friends-travel.jpg": 1.5094,
  "/stock-v3/ganga-rafting.jpg": 1.3333,
  "/stock-v3/gangotri-dham.jpg": 1.5094,
  "/stock-v3/goa-beach.jpg": 1.4997,
  "/stock-v3/golden-temple.jpg": 1.5041,
  "/stock-v3/group-tour-delhi.jpg": 1.4997,
  "/stock-v3/hero-himalaya.jpg": 1.4997,
  "/stock-v3/honeymoon-bali.jpg": 1.5403,
  "/stock-v3/indian-thali.jpg": 1.6667,
  "/stock-v3/japan-fuji.jpg": 1.7778,
  "/stock-v3/kedarnath-mandir.jpg": 1.3333,
  "/stock-v3/kerala-backwaters.jpg": 2.3055,
  "/stock-v3/kerala-houseboat.jpg": 1.3333,
  "/stock-v3/kheerganga.jpg": 1.7778,
  "/stock-v3/kuala-lumpur.jpg": 1.0522,
  "/stock-v3/kullu-valley.jpg": 1.5041,
  "/stock-v3/maldives-villa.jpg": 1.7765,
  "/stock-v3/manali-valley.jpg": 1.3333,
  "/stock-v3/manali-view.jpg": 1.4997,
  "/stock-v3/nepal-everest.jpg": 2.919,
  "/stock-v3/rajasthan-fort.jpg": 1.4447,
  "/stock-v3/shimla-train.jpg": 1.5059,
  "/stock-v3/singapore-bay.jpg": 1.498,
  "/stock-v3/spiti-valley.jpg": 1.3333,
  "/stock-v3/students-group.jpg": 1.4997,
  "/stock-v3/swiss-alps.jpg": 1.4997,
  "/stock-v3/taj-front-capture2805.jpg": 1.7634,
  "/stock-v3/taj-mahal.jpg": 1.4945,
  "/stock-v3/vaishno-devi.jpg": 1.779,
  "/stock-v3/varanasi-ghats.jpg": 1.4342,
  "/stock-v3/vietnam-lanterns.jpg": 1.4997,
  "/wonders/taj-mahal-4k.jpg": 0.6667,
  "/wonders/taj-mahal-wide.jpg": 1.7778,
  /* AI-generated destination photos (public/stock-v4): all 2880×3840, 3:4. */
  "/stock-v4/amber-fort-960.jpg": 0.75,
  "/stock-v4/andaman-beach-960.jpg": 0.75,
  "/stock-v4/dal-lake-960.jpg": 0.75,
  "/stock-v4/goa-beach-960.jpg": 0.75,
  "/stock-v4/kerala-backwaters-960.jpg": 0.75,
  "/stock-v4/kullu-valley-960.jpg": 0.75,
  "/stock-v4/manali-valley-960.jpg": 0.75,
  "/stock-v4/shimla-toy-train-960.jpg": 0.75,
  "/stock-v4/spiti-valley-960.jpg": 0.75,
  "/stock-v4/kheerganga-960.jpg": 0.75,
  "/stock-v4/ganga-rafting-960.jpg": 0.75,
  "/stock-v4/gangotri-dham-960.jpg": 0.75,
  "/stock-v4/badrinath-temple-960.jpg": 0.75,
  "/stock-v4/vaishno-devi-960.jpg": 0.75,
  "/stock-v4/ellora-caves-960.jpg": 0.75,
  "/stock-v4/dubai-skyline-960.jpg": 0.75,
  "/stock-v4/dubai-marina-960.jpg": 0.75,
  "/stock-v4/bangkok-wat-arun-960.jpg": 0.75,
  "/stock-v4/bali-temple-960.jpg": 0.75,
  "/stock-v4/singapore-bay-960.jpg": 0.75,
  "/stock-v4/kuala-lumpur-960.jpg": 0.75,
  "/stock-v4/hero-himalaya-960.jpg": 0.75,
};

export function heroAspect(image: string): number | undefined {
  return HERO_ASPECT[image];
}

/** A portrait photo cannot be cover-cropped into a wide hero without cutting
    the subject, so those frames show the whole picture instead of filling. */
export function showsWholePhoto(image: string): boolean {
  const ratio = HERO_ASPECT[image];
  return ratio !== undefined && ratio < 1;
}
