// "Betlémy ve videu" (design/DESIGN.md §30.2): Instagram reels, played in the video lightbox only after a click.

/** A clean reel URL of the content: https://www.instagram.com/reel/<id>/, without tracking parameters. */
const REEL_URL = /^https:\/\/www\.instagram\.com\/reel\/[\w-]+\/$/;

/** Whether `url` is a reel URL as the content stores it. */
export const isReelUrl = (url: string) => REEL_URL.test(url);

/** Instagram's own player of a reel, loaded in the video lightbox: …/reel/<id>/embed. */
export const reelEmbedUrl = (url: string) => `${url}embed`;
