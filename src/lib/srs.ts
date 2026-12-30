import type { SrsCard } from '../types';

export type SrsRating = 'again' | 'hard' | 'good' | 'easy';

export function createInitialCard(phraseId: string): SrsCard {
  return {
    phraseId,
    ease: 2.5,
    intervalDays: 0,
    repetitions: 0,
    dueAt: Date.now(),
  };
}

export function reviewCard(card: SrsCard, rating: SrsRating): SrsCard {
  const now = Date.now();
  const DAY = 24 * 60 * 60 * 1000;

  let ease = card.ease;
  let intervalDays = card.intervalDays;
  let repetitions = card.repetitions;

  if (rating === 'again') {
    repetitions = 0;
    intervalDays = 0;
    ease = Math.max(1.3, ease - 0.2);
    return { ...card, ease, intervalDays, repetitions, dueAt: now + 60 * 1000, lastReviewedAt: now };
  }

  if (rating === 'hard') {
    ease = Math.max(1.3, ease - 0.15);
    intervalDays = repetitions === 0 ? 1 : Math.max(1, Math.round(intervalDays * 1.2));
    repetitions += 1;
  } else if (rating === 'good') {
    if (repetitions === 0) intervalDays = 1;
    else if (repetitions === 1) intervalDays = 4;
    else intervalDays = Math.round(intervalDays * ease);
    repetitions += 1;
  } else {
    ease = Math.min(3.2, ease + 0.15);
    if (repetitions === 0) intervalDays = 3;
    else if (repetitions === 1) intervalDays = 7;
    else intervalDays = Math.round(intervalDays * ease * 1.3);
    repetitions += 1;
  }

  return {
    ...card,
    ease,
    intervalDays,
    repetitions,
    dueAt: now + intervalDays * DAY,
    lastReviewedAt: now,
  };
}

export function formatInterval(days: number, uiLang: 'vi' | 'en'): string {
  if (days <= 0) return uiLang === 'vi' ? '1 phút' : '1 min';
  if (days === 1) return uiLang === 'vi' ? '1 ngày' : '1 day';
  return uiLang === 'vi' ? `${days} ngày` : `${days} days`;
}
