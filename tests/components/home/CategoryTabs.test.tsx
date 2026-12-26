import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';

// Engine sub-path mocks (same shape the other home-block tests use).
vi.mock('@salla.sa/twilight-theme-engine/i18n', () => ({
  useTranslation: () => ({ t: (_k: string, fb?: string) => fb ?? _k, i18n: { language: 'ar' } }),
}));

vi.mock('@salla.sa/twilight-theme-engine/api/product', () => ({
  product: { list: vi.fn().mockResolvedValue({ items: [], next: null }) },
}));

vi.mock('@salla.sa/twilight-components-react', () => ({
  ProductsListSkeleton: () => <div data-testid="products-list-skeleton" />,
  SallaProductsList: () => <div data-testid="salla-products-list" />,
}));

vi.mock('../../../app/components/product', () => ({
  ProductCard: ({ product }: { product: { id: number } }) => <div>{product.id}</div>,
}));

vi.mock('@salla.sa/twilight-theme-engine/common', () => ({
  Link: ({ to, className, children }: { to: string; className?: string; children: React.ReactNode }) => (
    <a href={to} className={className}>
      {children}
    </a>
  ),
}));

import { CategoryTabs, categoryPath } from '../../../app/components/home/CategoryTabs';

// A tab whose banner carries editable overlay text laid over a clean photo.
const richTab = {
  title: { ar: 'العطور', en: 'Perfumes' },
  icon: 'sicon-spray',
  category: { id: 5, url: '/perfumes' },
  banner: 'https://cdn.example/perfumes.webp',
  banner_eyebrow: { ar: 'تشكيلة العطور', en: 'Perfume Collection' },
  banner_title: { ar: 'أناقة تفوح في كل لحظة', en: 'Elegance in every moment' },
  banner_subtitle: { ar: 'عطور فاخرة للرجال والنساء', en: 'Luxury scents' },
  banner_button: { ar: 'تسوّق العطور', en: 'Shop Perfumes' },
  banner_text_theme: 'light',
};
// A legacy tab: banner photo only, no overlay fields.
const legacyTab = {
  title: { ar: 'العود', en: 'Oud' },
  icon: 'sicon-gift',
  category: { id: 9, url: '/oud' },
  banner: 'https://cdn.example/oud.webp',
};

describe('CategoryTabs', () => {
  it('returns null when there are no tabs', () => {
    const { container } = render(<CategoryTabs data={{ tabs: [] }} />);
    expect(container.firstChild).toBeNull();
  });

  it('renders the active tab banner photo', () => {
    const { container } = render(<CategoryTabs data={{ tabs: [richTab] }} />);
    const img = container.querySelector('.category-tabs__banner-img');
    expect(img?.getAttribute('src')).toBe('https://cdn.example/perfumes.webp');
  });

  it('lays the editable overlay text over the banner in the current language (Arabic)', () => {
    const { container } = render(<CategoryTabs data={{ tabs: [richTab] }} />);
    const overlay = container.querySelector('.category-tabs__banner-overlay');
    expect(overlay).toBeTruthy();
    expect(container.querySelector('.category-tabs__banner-eyebrow')?.textContent).toBe(
      'تشكيلة العطور'
    );
    expect(container.querySelector('.category-tabs__banner-title')?.textContent).toBe(
      'أناقة تفوح في كل لحظة'
    );
    expect(container.querySelector('.category-tabs__banner-subtitle')?.textContent).toBe(
      'عطور فاخرة للرجال والنساء'
    );
    expect(container.querySelector('.category-tabs__banner-btn')?.textContent).toBe('تسوّق العطور');
  });

  it('applies the chosen text theme to the banner link', () => {
    const { container } = render(<CategoryTabs data={{ tabs: [richTab] }} />);
    const link = container.querySelector('.category-tabs__banner-link');
    expect(link?.className).toContain('category-tabs__banner-link--light');
  });

  it('honours the dark text theme', () => {
    const { container } = render(
      <CategoryTabs data={{ tabs: [{ ...richTab, banner_text_theme: 'dark' }] }} />
    );
    expect(container.querySelector('.category-tabs__banner-link')?.className).toContain(
      'category-tabs__banner-link--dark'
    );
  });

  it('renders no overlay for a legacy image-only tab', () => {
    const { container } = render(<CategoryTabs data={{ tabs: [legacyTab] }} />);
    expect(container.querySelector('.category-tabs__banner-img')?.getAttribute('src')).toBe(
      'https://cdn.example/oud.webp'
    );
    expect(container.querySelector('.category-tabs__banner-overlay')).toBeNull();
  });

  it('puts the link on the banner button, not on the whole banner, when there is a button', () => {
    const { container } = render(<CategoryTabs data={{ tabs: [richTab] }} />);
    expect(container.querySelector('a.category-tabs__banner-btn')?.getAttribute('href')).toBe(
      '/perfumes'
    );
    expect(container.querySelector('.category-tabs__banner-link')?.tagName).toBe('DIV');
  });

  it('keeps an image-only banner (no button) clickable as a whole', () => {
    const { container } = render(<CategoryTabs data={{ tabs: [legacyTab] }} />);
    expect(container.querySelector('a.category-tabs__banner-link')?.getAttribute('href')).toBe('/oud');
  });

  it('shows «عرض الكل» under the products, linking to the tab category (on by default)', () => {
    const { container } = render(<CategoryTabs data={{ tabs: [richTab] }} />);
    const more = container.querySelector('.category-tabs__more-btn');
    expect(more?.textContent).toBe('عرض الكل');
    expect(more?.getAttribute('href')).toBe('/perfumes');
  });

  it('hides «عرض الكل» when the switch is off (boolean or "false")', () => {
    for (const off of [false, 'false']) {
      const { container, unmount } = render(
        <CategoryTabs data={{ tabs: [richTab], show_all_button: off }} />
      );
      expect(container.querySelector('.category-tabs__more-btn')).toBeNull();
      unmount();
    }
  });

  it('builds the category link from the id when the picked value has no url', () => {
    const tab = { ...richTab, title: { ar: 'عطور نسائية', en: "Women's" }, category: 1637543073 };
    const { container } = render(<CategoryTabs data={{ tabs: [tab] }} />);
    expect(container.querySelector('a.category-tabs__banner-btn')?.getAttribute('href')).toBe(
      '/عطور-نسائية/c1637543073'
    );
    expect(container.querySelector('.category-tabs__more-btn')?.getAttribute('href')).toBe(
      '/عطور-نسائية/c1637543073'
    );
  });
});

describe('categoryPath', () => {
  it('keeps a relative url as-is', () => {
    expect(categoryPath(5, 'x', '/perfumes')).toBe('/perfumes');
  });
  it('does not pass an absolute store url through (Link would treat it as external)', () => {
    expect(categoryPath(7, 'عود', 'https://store.example/oud/c7')).toBe('/عود/c7');
  });
  it('falls back to a neutral slug, and to no link without an id', () => {
    expect(categoryPath(9, '  ', undefined)).toBe('/category/c9');
    expect(categoryPath(null, 'x', undefined)).toBe('');
  });
});
