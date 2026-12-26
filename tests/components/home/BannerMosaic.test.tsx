import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import { BannerMosaic } from '../../../app/components/home/BannerMosaic';

// Engine sub-path mocks (same shape the other home-block tests use).
vi.mock('@salla.sa/twilight-theme-engine/common', () => ({
  Link: ({
    to,
    children,
    className,
    style,
  }: {
    to: string;
    children?: React.ReactNode;
    className?: string;
    style?: React.CSSProperties;
  }) => (
    <a href={to} className={className} style={style}>
      {children}
    </a>
  ),
}));

vi.mock('@salla.sa/twilight-theme-engine/i18n', () => ({
  useTranslation: () => ({ t: (_k: string, fb?: string) => fb ?? _k, i18n: { language: 'ar' } }),
}));

// A text-only banner: colour/gradient background + editable bilingual overlay, no image.
const colorTile = {
  bg_color: '#5a3d2b',
  bg_color_2: '#8b5e3c',
  text_theme: 'light',
  eyebrow: { ar: 'عطور فرنسية', en: 'French Perfumes' },
  title: { ar: 'أناقة تفوح في كل لحظة', en: 'Elegance in every moment' },
  subtitle: { ar: 'عطور فاخرة للرجال والنساء', en: 'Luxury scents' },
  button_label: { ar: 'تسوّقي الآن', en: 'Shop now' },
  target: '/perfumes',
};
// An image banner with editable overlay text on top of the photo.
const imageRichTile = {
  picture: 'banner.jpg',
  title: { ar: 'العود الفاخر', en: 'Premium Oud' },
  text_theme: 'light',
  target: '/oud',
};
// Legacy banner: image + the old one-word caption, no overlay fields.
const legacyTile = {
  picture: 'legacy.jpg',
  caption: { ar: 'العروض', en: 'Offers' },
  target: '/offers',
};

describe('BannerMosaic', () => {
  it('returns null when there are no tiles', () => {
    const { container } = render(<BannerMosaic data={{ tiles: [] }} />);
    expect(container.firstChild).toBeNull();
  });

  it('renders one tile per data entry', () => {
    const { container } = render(
      <BannerMosaic data={{ tiles: [colorTile, imageRichTile, legacyTile] }} />
    );
    expect(container.querySelectorAll('.tr-mosaic__tile').length).toBe(3);
  });

  it('renders a text-only tile as a colour fill with no image', () => {
    const { container } = render(<BannerMosaic data={{ tiles: [colorTile] }} />);
    const tile = container.querySelector('.tr-mosaic__tile');
    expect(tile?.className).toContain('tr-mosaic__tile--plain');
    expect(tile?.className).toContain('tr-mosaic__tile--rich');
    expect(tile?.className).toContain('tr-mosaic__tile--light');
    expect(tile?.querySelector('img')).toBeNull();
    const fill = tile?.querySelector('.tr-mosaic__fill');
    expect(fill).toBeTruthy();
    // jsdom normalises colours, so assert on the gradient keyword, not the raw hex.
    expect(fill?.getAttribute('style')).toContain('gradient');
  });

  it('renders the editable overlay text in the current language (Arabic)', () => {
    const { container } = render(<BannerMosaic data={{ tiles: [colorTile] }} />);
    expect(container.querySelector('.tr-mosaic__eyebrow')?.textContent).toBe('عطور فرنسية');
    expect(container.querySelector('.tr-mosaic__title')?.textContent).toBe('أناقة تفوح في كل لحظة');
    expect(container.querySelector('.tr-mosaic__subtitle')?.textContent).toBe(
      'عطور فاخرة للرجال والنساء'
    );
    expect(container.querySelector('.tr-mosaic__btn')?.textContent).toBe('تسوّقي الآن');
  });

  it('uses a solid colour (no gradient) when only one colour is set', () => {
    const { container } = render(
      <BannerMosaic data={{ tiles: [{ ...colorTile, bg_color_2: '' }] }} />
    );
    const style = container.querySelector('.tr-mosaic__fill')?.getAttribute('style') || '';
    // jsdom normalises the solid hex to its rgb() form.
    expect(style).toContain('rgb(90, 61, 43)');
    expect(style).not.toContain('gradient');
  });

  it('keeps the photo and lays the overlay text over it when a picture is set', () => {
    const { container } = render(<BannerMosaic data={{ tiles: [imageRichTile] }} />);
    const tile = container.querySelector('.tr-mosaic__tile');
    expect(tile?.className).not.toContain('tr-mosaic__tile--plain');
    expect(tile?.querySelector('img')?.getAttribute('src')).toBe('banner.jpg');
    expect(tile?.querySelector('.tr-mosaic__overlay')).toBeTruthy();
    expect(tile?.querySelector('.tr-mosaic__title')?.textContent).toBe('العود الفاخر');
  });

  it('falls back to the legacy caption chip for old image-only banners', () => {
    const { container } = render(<BannerMosaic data={{ tiles: [legacyTile] }} />);
    const tile = container.querySelector('.tr-mosaic__tile');
    expect(tile?.querySelector('img')?.getAttribute('src')).toBe('legacy.jpg');
    expect(tile?.querySelector('.tr-mosaic__overlay')).toBeNull();
    expect(tile?.querySelector('.tr-mosaic__caption')?.textContent).toContain('العروض');
  });

  it('honours the dark text theme', () => {
    const { container } = render(
      <BannerMosaic data={{ tiles: [{ ...colorTile, text_theme: 'dark' }] }} />
    );
    expect(container.querySelector('.tr-mosaic__tile')?.className).toContain(
      'tr-mosaic__tile--dark'
    );
  });

  it('puts the link on the button, not on the whole tile, when the tile has a button', () => {
    const { container } = render(<BannerMosaic data={{ tiles: [colorTile] }} />);
    expect(container.querySelector('a.tr-mosaic__btn')?.getAttribute('href')).toBe('/perfumes');
    expect(container.querySelector('a.tr-mosaic__tile')).toBeNull();
    expect(container.querySelector('.tr-mosaic__tile')?.className).toContain('tr-mosaic__tile--linked');
  });

  it('links the whole tile when it has no button (image/caption banners)', () => {
    const { container } = render(<BannerMosaic data={{ tiles: [imageRichTile, legacyTile] }} />);
    const links = [...container.querySelectorAll('a.tr-mosaic__tile')].map((a) => a.getAttribute('href'));
    expect(links).toEqual(['/oud', '/offers']);
    expect(container.querySelector('a.tr-mosaic__btn')).toBeNull();
  });

  it('renders the button as plain text when the tile has no target', () => {
    const { container } = render(
      <BannerMosaic data={{ tiles: [{ ...colorTile, target: '' }] }} />
    );
    expect(container.querySelector('a')).toBeNull();
    expect(container.querySelector('span.tr-mosaic__btn')?.textContent).toBe('تسوّقي الآن');
  });
});
