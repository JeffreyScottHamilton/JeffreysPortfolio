export type AssetStatus = "ready" | "missing" | "planned" | "needs-replacement";
export type Media = {
  id: string;
  src?: string;
  alt: string;
  source: string;
  focal: string;
  status: AssetStatus;
  poster?: string;
  maskSrc?: string;
  kind?: "image" | "video";
};
export const portrait: Media = {
  id: "portrait",
  src: "/media/portrait-original.jpg",
  maskSrc: "/media/portrait-alpha.png",
  alt: "Jeffrey Hamilton smiling",
  source: "Original portfolio / assets/portrait.jpg",
  focal: "50% 45%",
  status: "ready",
};
export const portraitGeometry = {
  width: 1100,
  height: 1489,
  crop: { x: 100, y: 245, width: 900, height: 900 },
} as const;
export const videos: Media[] = [
  {
    id: "chest",
    src: "/media/chest.mp4",
    poster: "/media/chest-poster.jpg",
    alt: "A glowing chest opening in a Blender animation",
    source: "User upload: Chest opening blender animation.mp4",
    focal: "50% 50%",
    status: "ready",
    kind: "video",
  },
  {
    id: "speed",
    src: "/media/speed.mp4",
    poster: "/media/speed-poster.jpg",
    alt: "Gameplay recorded on a television",
    source: "User upload: The speed though.mp4",
    focal: "50% 50%",
    status: "ready",
    kind: "video",
  },
];

/**
 * About's life video: resting on "now", the words fade and it fills the
 * stage. While `status` isn't "ready" a "coming soon" frame shows instead,
 * so the site never points at a file that doesn't exist yet.
 * Self-hosted: run scripts/prepare-life-video.sh on the source file — it
 * writes the stream, poster and (optional) fallback to public/media/life/.
 * Or host it on YouTube and set `youtubeId` (nothing loads from YouTube
 * until the visitor presses play).
 */
export type LifeVideo = {
  status: AssetStatus;
  title: string;
  /** shown on the play button, e.g. "5 min" */
  length: string;
  alt: string;
  poster: string;
  /** adaptive stream (HLS): plays natively in Safari, via hls.js elsewhere */
  hls?: string;
  /** optional single-file fallback for browsers with neither */
  mp4?: string;
  captions?: string;
  youtubeId?: string;
  /** the frame's shape (width / height) */
  aspect: number;
};
export const lifeVideo: LifeVideo = {
  status: "planned",
  title: "My life, so far",
  length: "5 min",
  alt: "A short film of my life so far",
  poster: "/media/life/poster.jpg",
  hls: "/media/life/master.m3u8",
  aspect: 16 / 9,
};


/**
 * A couple of overlapped photos with each About year (none on "now": the
 * film takes that spot). STAND-INS until the real photos for each year
 * arrive: drop the files in public/media and swap the entries.
 */
export type Snap = { src: string; alt: string };
export const journeyPhotos: Record<"ch-2018" | "ch-2022" | "ch-2024" | "ch-now", Snap[]> = {
  "ch-2018": [
    { src: "/media/01.jpg", alt: "Karate team together with medals" },
    { src: "/media/colonial.jpg", alt: "Dressed up in colonial costumes" },
    { src: "/media/nerf-war.jpg", alt: "A Nerf battle in the woods" },
  ],
  "ch-2022": [
    { src: "/media/classroom.jpg", alt: "A classroom selfie with the whole class" },
    { src: "/media/watermelon.jpg", alt: "Rubber bands on a watermelon until it pops" },
    { src: "/media/IMG_9737.jpg", alt: "A selfie in the computer lab" },
  ],
  "ch-2024": [
    { src: "/media/IMG_2768.jpg", alt: "Friends at the bowling alley" },
    { src: "/media/IMG_9223.jpg", alt: "A group photo at the arcade" },
    { src: "/media/09.jpg", alt: "Friends together in a hot tub" },
  ],
  "ch-now": [],
};
