import { assetUrl } from "../lib/assetUrl";

// Media for the Gardner Construction Make Ready scroll film hero (src/components/ScrollFilm.tsx).
// Eight MiniMax H3 2K photo-to-video clips of one unified North Texas commercial campus,
// joined into three 24fps scrubbable files (1600x900 desktop, 960x540 mobile, keyframe every 6 frames,
// no B-frames, no audio, 4-frame crossfade at each join, +faststart).
// `cuts` are the frames (24 fps) where each clip starts; the last number is the total frame count.

export type FilmSourceId = "site" | "tour1" | "tour2";

export interface FilmSourceMedia {
  desktop: string;
  mobile: string;
  cuts: readonly number[];
}

export const filmMedia = {
  open: {
    small: assetUrl("/film/gardner-open-960.webp"),
    large: assetUrl("/film/gardner-open.webp"),
  },
  hypeReel: assetUrl("/film/gardner-makeready-hype.mp4"),
  site: {
    desktop: assetUrl("/film/gardner-site-desktop.mp4"),
    mobile: assetUrl("/film/gardner-site-mobile.mp4"),
    cuts: [0, 158, 312],
  },
  tour1: {
    desktop: assetUrl("/film/gardner-tour1-desktop.mp4"),
    mobile: assetUrl("/film/gardner-tour1-mobile.mp4"),
    cuts: [0, 124, 278, 398, 552],
  },
  tour2: {
    desktop: assetUrl("/film/gardner-tour2-desktop.mp4"),
    mobile: assetUrl("/film/gardner-tour2-mobile.mp4"),
    cuts: [0, 124, 295],
  },
} as const satisfies {
  open: { small: string; large: string };
  hypeReel: string;
  site: FilmSourceMedia;
  tour1: FilmSourceMedia;
  tour2: FilmSourceMedia;
};
