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
export const gallery: Media[] = [
  ["IMG_2499", "Friends around a table"],
  ["IMG_2200", "Friends dressed up together outdoors"],
  ["IMG_2768", "Friends at the bowling alley"],
  ["IMG_6586", "Hanging out with friends"],
  ["IMG_7184", "An evening outside with friends"],
  ["IMG_7371", "Friends sharing a meal"],
  ["IMG_8200", "A day out with friends in the car"],
  ["IMG_8282", "A gathering with friends"],
  ["IMG_9223", "A group photo at the arcade"],
  ["01", "Karate team together with medals"],
  ["09", "Friends together in a hot tub"],
  ["classroom", "A classroom selfie with the whole class"],
  ["nerf-war", "A Nerf battle in the woods"],
  ["IMG_9432", "A late-night drive with friends"],
  ["watermelon", "Rubber bands on a watermelon until it pops"],
  ["colonial", "Dressed up in colonial costumes"],
  ["IMG_2254", "Late at night with friends"],
  ["hot-tub-night", "Friends in a hot tub at night"],
  ["IMG_9737", "A selfie in the computer lab"],
].map(([id, alt]) => ({
  id,
  src: `/media/${id}.jpg`,
  alt,
  source: /^\d+$/.test(id)
    ? `Original portfolio / assets/friends/${id}.jpg`
    : "User upload",
  focal: "50% 50%",
  status: "ready",
}));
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
 * About's life video. While `status` isn't "ready" the photo gallery shows
 * instead, so the site never points at a file that doesn't exist yet.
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
 * Photos shown with each About year, by gallery id. STAND-INS until the
 * real childhood photos for each year arrive: swap the ids (add the files to
 * public/media and to `gallery` above). Photos not listed are not shown on
 * the desktop timeline.
 */
export const journeyPhotos: Record<"ch-2018" | "ch-2022" | "ch-2024" | "ch-now", string[]> = {
  "ch-2018": ["01", "colonial", "nerf-war"],
  "ch-2022": ["classroom", "watermelon", "IMG_9737"],
  "ch-2024": ["IMG_2768", "IMG_9223", "09"],
  "ch-now": ["IMG_2499", "IMG_8282", "IMG_7371", "hot-tub-night"],
};
