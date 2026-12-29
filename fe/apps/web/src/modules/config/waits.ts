/**
 * How long a call may wait that answers only after a webhook had its answer: sending one again, and moving the clock,
 * which sends all that came due, one after another. The longest a vendor waits for the app is 30 seconds (SePay).
 * `next.config.ts` gives the way to the control API the same time.
 */
export const WEBHOOK_WAIT_MS = 120_000

/** The code of a call that went out and got no answer of the control API: it may have been carried out. */
export const NO_ANSWER = "no_answer"
