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

import { CategoryTabs } from '../../../app/components/home/CategoryTabs';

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

  it('links the banner to the active category url', () => {
    const { container } = render(<CategoryTabs data={{ tabs: [richTab] }} />);
    expect(container.querySelector('.category-tabs__banner-link')?.getAttribute('href')).toBe(
      '/perfumes'
    );
  });
});
