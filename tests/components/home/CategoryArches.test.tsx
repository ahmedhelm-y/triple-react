import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';

vi.mock('@salla.sa/twilight-theme-engine/i18n', () => ({
  useTranslation: () => ({ t: (_k: string, fb?: string) => fb ?? _k, i18n: { language: 'ar' } }),
}));

vi.mock('@salla.sa/twilight-theme-engine/common', () => ({
  Link: ({ to, className, children }: { to: string; className?: string; children: React.ReactNode }) => (
    <a href={to} className={className}>
      {children}
    </a>
  ),
}));

import { CategoryArches } from '../../../app/components/home/CategoryArches';

const arch = (n: number) => ({
  photo: `https://cdn.example/${n}.webp`,
  label: { ar: `تصنيف ${n}`, en: `Category ${n}` },
  hint: { ar: `وصف ${n}`, en: `Hint ${n}` },
  target: `/c${n}`,
});
const four = [arch(1), arch(2), arch(3), arch(4)];

describe('CategoryArches', () => {
  it('returns null when no arch has both a photo and a label', () => {
    const { container } = render(<CategoryArches data={{ arches: [{ photo: '', label: { ar: 'x' } }] }} />);
    expect(container.firstChild).toBeNull();
  });

  it('renders every arch with its label, hint and link', () => {
    const { container } = render(<CategoryArches data={{ arches: four }} />);
    expect(container.querySelectorAll('.tr-arches > li')).toHaveLength(4);
    expect(container.querySelector('.tr-arches__label')?.textContent).toBe('تصنيف 1');
    expect(container.querySelector('.tr-arches__hint')?.textContent).toBe('وصف 1');
    expect(container.querySelector('a.tr-arches__item')?.getAttribute('href')).toBe('/c1');
  });

  it('centers the items by default (center_items unset)', () => {
    const { container } = render(<CategoryArches data={{ arches: four, per_row: '5' }} />);
    expect(container.querySelector('.tr-arches')?.classList.contains('tr-arches--center')).toBe(true);
  });

  it('centers the items when the switch is on', () => {
    const { container } = render(<CategoryArches data={{ arches: four, center_items: true }} />);
    expect(container.querySelector('.tr-arches')?.classList.contains('tr-arches--center')).toBe(true);
  });

  it('keeps the start-aligned grid when the switch is off (boolean or string)', () => {
    for (const off of [false, 'false']) {
      const { container, unmount } = render(<CategoryArches data={{ arches: four, center_items: off }} />);
      expect(container.querySelector('.tr-arches')?.classList.contains('tr-arches--center')).toBe(false);
      unmount();
    }
  });

  it('passes the per-row count to the CSS variable used by the centered row width', () => {
    const { container } = render(<CategoryArches data={{ arches: four, per_row: [{ value: '4' }] }} />);
    const list = container.querySelector('.tr-arches') as HTMLElement;
    expect(list.style.getPropertyValue('--arch-cols')).toBe('4');
  });
});
