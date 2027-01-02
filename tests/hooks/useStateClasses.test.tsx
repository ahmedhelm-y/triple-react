import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { useStateClasses } from '../../app/hooks/useStateClasses';

function Heart({ added }: { added: boolean }) {
  const ref = useStateClasses({
    'is-added pulse-anime': added,
    'not-added un-favorited': !added,
  });
  return <salla-button ref={ref} className="btn--wishlist animated" />;
}

describe('useStateClasses', () => {
  it('toggles the state classes on mount and on every change', () => {
    const { container, rerender } = render(<Heart added={false} />);
    const el = container.querySelector('salla-button')!;
    expect(el.classList.contains('not-added')).toBe(true);
    expect(el.classList.contains('un-favorited')).toBe(true);
    expect(el.classList.contains('is-added')).toBe(false);

    rerender(<Heart added />);
    expect(el.classList.contains('is-added')).toBe(true);
    expect(el.classList.contains('pulse-anime')).toBe(true);
    expect(el.classList.contains('not-added')).toBe(false);
  });

  it("keeps the web component's own classes, so it never loses `hydrated` and vanishes", () => {
    const { container, rerender } = render(<Heart added={false} />);
    const el = container.querySelector('salla-button')!;
    // What Stencil adds once <salla-button> upgrades; Salla hides salla-* elements without it.
    el.classList.add('s-button-wrap', 'hydrated');

    rerender(<Heart added />);
    rerender(<Heart added={false} />);

    expect(el.classList.contains('hydrated')).toBe(true);
    expect(el.classList.contains('s-button-wrap')).toBe(true);
    expect(el.classList.contains('btn--wishlist')).toBe(true);
    expect(el.classList.contains('not-added')).toBe(true);
  });
});
