import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render } from '@testing-library/react';
import { IntlProvider } from 'react-intl';
import messages from '../../locales/en.json';
import type { InstagramFeedResponse, InstagramPost } from '../../api/instagram/instagramTypes';
import { InstagramFeed } from './InstagramFeed';

const state: { data?: InstagramFeedResponse } = {};

vi.mock('../../api/instagram/useGetInstagramFeed.ts', () => ({
  useGetInstagramFeed: () => ({ data: state.data, isLoading: false, isError: false }),
}));
vi.mock('../../utils/analytics.ts', () => ({ track: () => {} }));

const sizes = (id: string) => ({
  small: { width: 225, height: 400, mediaUrl: `https://behold.pictures/${id}-s.jpg` },
  medium: { width: 394, height: 700, mediaUrl: `https://behold.pictures/${id}-m.jpg` },
  large: { width: 563, height: 1000, mediaUrl: `https://behold.pictures/${id}-l.jpg` },
});

const post = (id: string, overrides: Partial<InstagramPost> = {}): InstagramPost => ({
  id,
  caption: `Post ${id}`,
  permalink: `https://www.instagram.com/p/${id}/`,
  timestamp: '2026-11-16T03:44:02+0000',
  mediaType: 'IMAGE',
  mediaUrl: `https://cdninstagram.com/${id}.jpg`,
  ...overrides,
});

function renderFeed() {
  return render(
    <IntlProvider locale="en" messages={messages}>
      <InstagramFeed />
    </IntlProvider>,
  );
}

const imageSources = (container: HTMLElement) =>
  [...container.querySelectorAll('img')].map((img) => img.getAttribute('src'));

describe('InstagramFeed', () => {
  beforeEach(() => {
    state.data = undefined;
  });

  it("shows a reel's still image, not its video file", () => {
    state.data = {
      username: 'vfa',
      posts: [
        post('reel', {
          mediaType: 'VIDEO',
          mediaUrl: 'https://cdninstagram.com/reel.mp4',
          thumbnailUrl: 'https://cdninstagram.com/reel-thumb.jpg',
          sizes: sizes('reel'),
        }),
      ],
    };
    const { container } = renderFeed();
    const img = container.querySelector('img')!;
    expect(img.getAttribute('src')).toBe('https://behold.pictures/reel-m.jpg');
    expect(img.getAttribute('srcset')).toContain('https://behold.pictures/reel-l.jpg 563w');
  });

  it("falls back to the reel's thumbnail when Behold sizes are missing", () => {
    state.data = {
      username: 'vfa',
      posts: [
        post('reel', {
          mediaType: 'VIDEO',
          mediaUrl: 'https://cdninstagram.com/reel.mp4',
          thumbnailUrl: 'https://cdninstagram.com/reel-thumb.jpg',
        }),
      ],
    };
    const { container } = renderFeed();
    expect(imageSources(container)).toEqual(['https://cdninstagram.com/reel-thumb.jpg']);
  });

  it('skips a reel with no image and fills its spot with the next post', () => {
    state.data = {
      username: 'vfa',
      posts: [
        post('a'),
        post('reel', { mediaType: 'VIDEO', mediaUrl: 'https://cdninstagram.com/reel.mp4' }),
        post('b'),
        post('c'),
      ],
    };
    const { container } = renderFeed();
    expect(imageSources(container)).toEqual([
      'https://cdninstagram.com/a.jpg',
      'https://cdninstagram.com/b.jpg',
      'https://cdninstagram.com/c.jpg',
    ]);
  });
});
