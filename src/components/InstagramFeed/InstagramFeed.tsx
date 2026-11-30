import { useIntl } from 'react-intl';
import { useGetInstagramFeed } from '../../api/instagram/useGetInstagramFeed';
import { getPostImage, type PostImage } from '../../api/instagram/getPostImage';
import type { InstagramPost } from '../../api/instagram/instagramTypes';
import { track } from '../../utils/analytics';
import { SkeletonBlock } from '../Skeleton/Skeleton';
import styles from './InstagramFeed.module.css';

export function InstagramFeed() {
  const intl = useIntl();
  const { data, isLoading, isError } = useGetInstagramFeed();

  if (isLoading)
    return (
      <section className={styles.section} aria-busy="true">
        <SkeletonBlock className={styles.skeletonHeading} />
        <div className={styles.skeletonGrid}>
          {[0, 1, 2].map((i) => (
            <SkeletonBlock key={i} className={styles.skeletonPost} />
          ))}
        </div>
      </section>
    );
  if (isError || !data?.posts?.length) return null;

  const posts = data.posts
    .map((post) => ({ post, image: getPostImage(post) }))
    .filter((entry): entry is { post: InstagramPost; image: PostImage } => !!entry.image)
    .slice(0, 3);
  if (!posts.length) return null;
  const profileUrl = `https://www.instagram.com/${data.username}/`;

  return (
    <section className={styles.section} aria-labelledby="instagram-heading">
      <h2 id="instagram-heading" className={styles.heading}>
        {intl.formatMessage({ id: 'instagram.heading' })}
      </h2>
      <ul className={styles.grid}>
        {posts.map(({ post, image }) => {
          const captionSnippet = post.caption?.slice(0, 100) ?? '';
          return (
            <li key={post.id}>
              <a
                href={post.permalink}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.post}
                aria-label={intl.formatMessage(
                  { id: 'instagram.postLinkLabel' },
                  { caption: captionSnippet },
                )}
                onClick={() =>
                  track({ name: 'social_click', event_label: `instagram_post_${post.id}` })
                }
              >
                <img
                  src={image.src}
                  srcSet={image.srcSet}
                  sizes={image.srcSet ? '(min-width: 1600px) 520px, 33vw' : undefined}
                  alt=""
                  aria-hidden="true"
                  className={styles.image}
                  loading="lazy"
                />
                <div className={styles.overlay} aria-hidden="true">
                  <span className={styles.overlayText}>
                    {intl.formatMessage({ id: 'instagram.viewPost' })}
                  </span>
                </div>
              </a>
            </li>
          );
        })}
      </ul>
      <a
        href={profileUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={styles.viewMore}
        onClick={() => track({ name: 'social_click', event_label: 'instagram_link' })}
      >
        {intl.formatMessage({ id: 'instagram.viewMore' }, { handle: data.username })}
      </a>
    </section>
  );
}
