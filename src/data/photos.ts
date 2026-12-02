export type Photo = {
  /** Path in `public/`, such as `/photos/name.jpg`. */
  src: string;
  alt: string;
  /** Intrinsic pixel size. The wall uses this for the natural aspect ratio. */
  width: number;
  height: number;
  /** Shown under the image when set. */
  caption?: string;
  /** Shown with the caption when set. */
  date?: string;
  /** `lg` spans wider. `sm` sits smaller in its column. */
  size?: "lg" | "sm";
};

/**
 * PREVIEW ONLY. These are sample photos so the photo wall can be reviewed.
 * They are free-licensed Unsplash images delivered by Lorem Picsum and saved in
 * public/photos/samples/. They are not site content. Replace this array with
 * real photos and delete the sample files. Do not add more samples.
 *
 * Picsum ids: fjord 1015, canyon 1016, road 1018, pug 1025, tent 1036,
 * waterfall 1039, flowers 106, cliff 1043, castle 1040, forest 28,
 * snow 29, path 17, falls 15, shore 16.
 */
export const photos: Photo[] = [
  {
    src: "/photos/samples/fjord.jpg",
    alt: "People on a cliff above a blue fjord",
    width: 1600,
    height: 1067,
    size: "lg",
  },
  {
    src: "/photos/samples/road.jpg",
    alt: "A wet road winding through green hills",
    width: 1000,
    height: 1500,
  },
  {
    src: "/photos/samples/canyon.jpg",
    alt: "Red rock canyon in late light",
    width: 1500,
    height: 1000,
  },
  {
    src: "/photos/samples/pug.jpg",
    alt: "A pug wrapped in a plaid blanket",
    width: 1200,
    height: 1200,
    size: "sm",
  },
  {
    src: "/photos/samples/tent.jpg",
    alt: "A yellow tent in snow below a mountain",
    width: 1600,
    height: 900,
    size: "lg",
  },
  {
    src: "/photos/samples/waterfall.jpg",
    alt: "A waterfall dropping into a mossy forest",
    width: 900,
    height: 1350,
  },
  {
    src: "/photos/samples/flowers.jpg",
    alt: "Pink flowers against a blue sky",
    width: 1500,
    height: 1000,
    size: "sm",
  },
  {
    src: "/photos/samples/cliff.jpg",
    alt: "A granite cliff reflected in a river",
    width: 900,
    height: 1400,
  },
  {
    src: "/photos/samples/castle.jpg",
    alt: "A white castle on a wooded ridge",
    width: 1400,
    height: 933,
    size: "lg",
  },
  {
    src: "/photos/samples/forest.jpg",
    alt: "A stream running through a green forest",
    width: 1200,
    height: 1200,
  },
  {
    src: "/photos/samples/snow.jpg",
    alt: "A snowy mountain ridge under a blue sky",
    width: 1000,
    height: 1400,
  },
  {
    src: "/photos/samples/path.jpg",
    alt: "A gravel path through a grassy field",
    width: 1500,
    height: 900,
    size: "sm",
  },
  {
    src: "/photos/samples/falls.jpg",
    alt: "A thin waterfall in a rocky gorge",
    width: 1100,
    height: 1100,
  },
  {
    src: "/photos/samples/shore.jpg",
    alt: "Driftwood on rocks along a calm shore",
    width: 900,
    height: 1300,
  },
];
