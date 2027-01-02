import { useCallback } from 'react';

/**
 * Toggle state classes (e.g. `is-added` on a wishlist heart) on a Salla web component such as
 * `<salla-button>`, without React ever rewriting its `class` attribute.
 *
 * Why: when a changing class sits in `className`, React replaces the whole `class` attribute on
 * every change. That drops the `hydrated` class Stencil adds once the component upgrades, and
 * Salla's stylesheet hides any un-hydrated `salla-*` element (`visibility: hidden`), so the
 * button vanished the moment it was clicked. Keep `className` static and pass the changing
 * classes here; they are toggled through `classList`, which leaves `hydrated` alone.
 *
 * Returns a callback ref. Its identity changes with the class state, so React re-attaches it
 * and the classes are re-applied on mount, on remount and on every state change.
 *
 * @param classes map of space-separated class names → whether they should be present
 */
export function useStateClasses(classes: Record<string, boolean>) {
  const signature = Object.entries(classes)
    .map(([names, on]) => `${names}=${on ? 1 : 0}`)
    .join('|');

  return useCallback(
    (el: Element | null) => {
      if (!el) return;
      for (const [names, on] of Object.entries(classes)) {
        for (const name of names.split(/\s+/)) {
          if (name) el.classList.toggle(name, on);
        }
      }
    },
    // `signature` is `classes` in a stable form; the object itself is new on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [signature]
  );
}
