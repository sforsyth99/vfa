export const INSTAGRAM_FEED_URL = 'https://feeds.behold.so/o7gs84gZBeIjivEOMXEZ';

export interface InstagramImageSize {
  width: number;
  height: number;
  mediaUrl: string;
}

export interface InstagramPost {
  id: string;
  caption: string;
  permalink: string;
  timestamp: string;
  mediaType: 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM';
  /** For VIDEO posts this is the video file itself, not an image. */
  mediaUrl: string;
  /** Instagram's still frame for VIDEO posts. */
  thumbnailUrl?: string;
  /** JPEG renditions hosted by Behold — present for every media type, including video. */
  sizes?: {
    small?: InstagramImageSize;
    medium?: InstagramImageSize;
    large?: InstagramImageSize;
    full?: InstagramImageSize;
  };
}

export interface InstagramFeedResponse {
  username: string;
  posts: InstagramPost[];
}
