import type { InstagramPost } from './instagramTypes';

export interface PostImage {
  src: string;
  srcSet?: string;
}

/**
 * Picks an image for a post. Prefers Behold's JPEG renditions, which exist for
 * every post (reels included) and don't expire like Instagram CDN links. Falls
 * back to the video thumbnail, and only uses mediaUrl for non-video posts —
 * for reels mediaUrl is an MP4, which an <img> can't display.
 */
export function getPostImage(post: InstagramPost): PostImage | undefined {
  const renditions = [post.sizes?.small, post.sizes?.medium, post.sizes?.large].filter(
    (size) => size?.mediaUrl,
  );
  if (renditions.length) {
    return {
      src: (post.sizes?.medium ?? renditions[0]!).mediaUrl,
      srcSet: renditions.map((size) => `${size!.mediaUrl} ${size!.width}w`).join(', '),
    };
  }
  if (post.mediaType === 'VIDEO') {
    return post.thumbnailUrl ? { src: post.thumbnailUrl } : undefined;
  }
  return post.mediaUrl ? { src: post.mediaUrl } : undefined;
}
