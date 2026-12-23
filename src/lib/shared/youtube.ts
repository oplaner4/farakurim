// YouTube videos, played from youtube-nocookie.com only after a click (YoutubePlayer).

/** "2:22": a video length in seconds as minutes and seconds. */
export function formatDuration(seconds: number): string {
  const s = Math.round(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** The player, loaded only after a click: no cookies, starts at once. */
export const youtubeEmbedUrl = (id: string) => `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;

/** The video on YouTube: the link without JS. */
export const youtubeWatchUrl = (id: string) => `https://www.youtube.com/watch?v=${id}`;
