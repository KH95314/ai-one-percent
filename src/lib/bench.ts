/**
 * The benchmark's edition and the frontier it was written against.
 *
 * The questions describe behaviour relative to "today's frontier", and the frontier moves.
 * Every number that dates the questions lives in FRONTIER below, so a quarterly review
 * changes these values (and the version), not the wording of the questions.
 * The review procedure is in FRONTIER.md at the repo root.
 */

/** Where the source lives; linked from the page footer. */
export const REPO_URL = 'https://github.com/KH95314/ai-one-percent'
/** Where the test is published, with a trailing slash. Link previews need absolute addresses. */
export const SITE_URL = 'https://kh95314.github.io/ai-one-percent/'

export const BENCH = {
  /**
   * YYYY.MM, the month of the review, plus .N for a second edition in the same month.
   * Bump on every change to FRONTIER, an option, or the scoring.
   */
  version: '2026.12.2',
  /** The day FRONTIER was last checked against the real frontier. */
  reviewedAt: '2026-12-20',
  /** After this many days without a review the page says the edition may be out of date. */
  reviewEveryDays: 120,
} as const

/**
 * Sample-size rules. Below MIN_SAMPLE answers for an edition the page keeps the hand-set model;
 * within a calibrated edition, any score that fewer than MIN_TAIL respondents reach also falls
 * back to the model, so a thin top end never rests on a handful of people.
 */
export const MIN_SAMPLE = 1000
export const MIN_TAIL = 30
/**
 * The share of knowledge workers the people who take this test stand for, used by the calibration
 * script unless --sample-share says otherwise. People who take an AI test are the ones already
 * using it: Gallup (May 2026) has 15% of US employees using AI daily, and Microsoft's 2026 Work
 * Trend Index has 16% of AI-using knowledge workers as "Frontier Professionals".
 */
export const DEFAULT_SAMPLE_SHARE = 0.15

/** The frontier as of BENCH.reviewedAt. Read by the question bank. */
export const FRONTIER = {
  /** "Something AI couldn't do N months ago" (question: retest). */
  retestMonths: 3,
  /** A long hand-off that a level-2 person waits on (question: waiting). */
  longTaskMinutes: 20,
  /** A run that has drifted: when to kill it (question: giveup). */
  driftMinutes: 40,
  /** Agents at once: a fleet starts here (level 3); a swarm starts at `swarm` (level 4) (question: parallel). */
  fleet: 3,
  swarm: 10,
  /**
   * US dollars a month: casual use, the start of serious use, heavy spend (question: spend).
   * Boundaries sit between the common plan prices ($20, $100, $200), never on them, so a few
   * dollars either side of a plan never changes the answer.
   */
  spend: { basic: 60, mid: 150, high: 1500 },
  /** How far back "the same week" is compared (question: multiple). */
  lookbackMonths: 18,
} as const

const DAY = 86_400_000

export function reviewAgeDays(now = new Date()): number {
  return Math.floor((now.getTime() - new Date(`${BENCH.reviewedAt}T00:00:00Z`).getTime()) / DAY)
}

export const isStale = (now = new Date()) => reviewAgeDays(now) > BENCH.reviewEveryDays

/** "$2,000" */
export const usd = (n: number) => `$${n.toLocaleString('en-US')}`
