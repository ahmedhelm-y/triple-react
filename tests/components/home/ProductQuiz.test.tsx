import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, fireEvent } from '@testing-library/react';

vi.mock('@salla.sa/twilight-theme-engine/i18n', () => ({
  useTranslation: () => ({ t: (_k: string, fb?: string) => fb ?? _k, i18n: { language: 'ar' } }),
}));
vi.mock('@salla.sa/twilight-components-react', () => ({
  SallaProductsList: () => null,
  ProductsListSkeleton: () => null,
}));
vi.mock('../../../app/components/product', () => ({ ProductCard: () => null }));
vi.mock('@salla.sa/twilight-theme-engine/api/product', () => ({ product: { list: vi.fn() } }));

import { ProductQuiz } from '../../../app/components/home/ProductQuiz';

// Two answers with NO linked category — the case that regressed: selection was
// keyed on the (empty, identical) category id, so clicking one marked both.
const data = {
  questions: [
    { question: 'لمن تبحث عن عطر؟', answer_1: 'عطر نسائي', answer_2: 'عطر رجالي' },
    { question: 'المناسبة؟', answer_1: 'يومي', answer_2: 'سهرة' },
  ],
};

describe('ProductQuiz answer selection', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('marks only the clicked answer, even when answers share no category', () => {
    const { container } = render(<ProductQuiz data={data} />);

    // Leave the intro screen.
    fireEvent.click(container.querySelector('.tr-quiz__start')!);

    const answers = () =>
      [...container.querySelectorAll('.tr-quiz__question:not([hidden]) .tr-quiz__answer')] as HTMLElement[];
    const [a0, a1] = answers();

    fireEvent.click(a0);

    // Only the clicked answer is pressed — not both.
    expect(a0.getAttribute('aria-pressed')).toBe('true');
    expect(a1.getAttribute('aria-pressed')).toBe('false');
  });
});
