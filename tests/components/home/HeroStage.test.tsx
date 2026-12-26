import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';

vi.mock('@salla.sa/twilight-theme-engine/i18n', () => ({
  useTranslation: () => ({ t: (_k: string, fb?: string) => fb ?? _k, i18n: { language: 'ar' } }),
}));

vi.mock('@salla.sa/twilight-theme-engine/common', () => ({
  Link: ({ to, className, children }: { to: string; className?: string; children?: React.ReactNode }) => (
    <a href={to} className={className}>
      {children}
    </a>
  ),
}));

vi.mock('../../../app/hooks/useMotionAllowed', () => ({ useMotionAllowed: () => false }));

import { HeroStage } from '../../../app/components/home/HeroStage';

const clip = (n: number) => ({
  media_kind: 'clip',
  clip: `https://cdn.example/clip-${n}.mp4`,
  picture: '',
  headline: { ar: `عنوان ${n}`, en: `Title ${n}` },
});

describe('HeroStage', () => {
  it('ships the opening clip in the first render (src + autoplay + preload), not after hydration', () => {
    const { container } = render(<HeroStage data={{ scenes: [clip(1)] }} />);
    const video = container.querySelector('video') as HTMLVideoElement;
    expect(video.getAttribute('src')).toBe('https://cdn.example/clip-1.mp4');
    expect(video.autoplay).toBe(true);
    expect(video.getAttribute('preload')).toBe('auto');
    expect(video.muted).toBe(true);
  });

  it('renders no poster when the clip scene has no picture', () => {
    const { container } = render(<HeroStage data={{ scenes: [clip(1)] }} />);
    expect(container.querySelector('video')?.getAttribute('poster')).toBeNull();
  });

  it('keeps later clips lazy (no src until their scene is shown)', () => {
    const { container } = render(<HeroStage data={{ scenes: [clip(1), clip(2)] }} />);
    const later = container.querySelectorAll('video')[1] as HTMLVideoElement;
    expect(later.getAttribute('src')).toBeNull();
    expect(later.dataset.clip).toBe('https://cdn.example/clip-2.mp4');
    expect(later.getAttribute('preload')).toBe('none');
  });

  it('shows no chapters bar for a single scene', () => {
    const { container } = render(<HeroStage data={{ scenes: [clip(1)] }} />);
    expect(container.querySelector('.tr-stage__chapters')).toBeNull();
  });
});
