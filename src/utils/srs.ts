import { addDays } from 'date-fns';
import { REVIEW_INTERVALS } from './constants';
import { nowJakarta, toISODate } from './dates';
import type { MasteryStatus, ReviewResult } from '@/types';

export interface SRSCalculation {
  previousInterval: number;
  nextInterval: number;
  nextReviewAt: string;
  nextStatus: MasteryStatus;
}

/**
 * Find the index in REVIEW_INTERVALS closest to or >= currentInterval.
 */
function getIntervalIndex(currentInterval: number): number {
  for (let i = 0; i < REVIEW_INTERVALS.length; i++) {
    if (currentInterval <= REVIEW_INTERVALS[i]) {
      return i;
    }
  }
  return REVIEW_INTERVALS.length - 1;
}

/**
 * Compute the next review interval, date, and mastery status based on the PRD SRS rules:
 * Default intervals: [0, 1, 3, 7, 14, 30] days.
 * - again: resets to Day 0 (review again today), status -> learning
 * - hard: steps back or repeats current interval (minimum 1 day if > 0), status -> learning
 * - good: advances to next interval in [0, 1, 3, 7, 14, 30]
 * - easy: advances two steps (or to 30 days)
 */
export function calculateNextReview(
  currentInterval: number,
  result: ReviewResult,
  baseDate?: Date
): SRSCalculation {
  const today = baseDate ?? nowJakarta();
  const currentIdx = getIntervalIndex(currentInterval);
  let nextInterval: number;
  let nextStatus: MasteryStatus;

  switch (result) {
    case 'again': {
      nextInterval = 0;
      nextStatus = 'learning';
      break;
    }
    case 'hard': {
      const prevIdx = Math.max(0, currentIdx - 1);
      nextInterval = currentInterval === 0 ? 1 : REVIEW_INTERVALS[prevIdx] || 1;
      nextStatus = 'learning';
      break;
    }
    case 'good': {
      const nextIdx = Math.min(REVIEW_INTERVALS.length - 1, currentIdx + 1);
      nextInterval = REVIEW_INTERVALS[nextIdx];
      if (nextInterval >= 30) {
        nextStatus = 'mastered';
      } else if (nextInterval >= 3) {
        nextStatus = 'review';
      } else {
        nextStatus = 'learning';
      }
      break;
    }
    case 'easy': {
      const nextIdx = Math.min(REVIEW_INTERVALS.length - 1, currentIdx + 2);
      nextInterval = REVIEW_INTERVALS[nextIdx];
      if (nextInterval >= 14) {
        nextStatus = 'mastered';
      } else {
        nextStatus = 'review';
      }
      break;
    }
  }

  const nextDate = addDays(today, nextInterval);

  return {
    previousInterval: currentInterval,
    nextInterval,
    nextReviewAt: toISODate(nextDate),
    nextStatus,
  };
}

/**
 * Human-readable label for an interval in days.
 */
export function formatIntervalLabel(days: number): string {
  if (days === 0) return 'Today';
  if (days === 1) return '1 day';
  return `${days} days`;
}
