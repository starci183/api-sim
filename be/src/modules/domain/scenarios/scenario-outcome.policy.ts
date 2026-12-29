import type {
    ScenarioDeliverySign,
    ScenarioOutcome,
    ScenarioPayment,
    ScenarioReason,
    WatchedDelivery,
} from "./scenarios.contracts"

/** A judgement, or null while it is too early for one. */
export type ScenarioJudgement = ScenarioOutcome | null

/** Before its turn. */
export const WAITING_STEP: ScenarioOutcome = {
    stage: "waiting",
    durationMs: null,
    status: null,
    reason: null,
    payment: null,
}

/** While it is played; `payment` is the transfer it is. */
export const runningStep = (payment: ScenarioPayment | null = null): ScenarioOutcome => ({
    ...WAITING_STEP,
    stage: "running",
    payment,
})

/** It happened. */
export const doneStep = (durationMs: number, status: number | null = null): ScenarioOutcome => ({
    stage: "done",
    durationMs,
    status,
    reason: null,
    payment: null,
})

/** It did not come as told. */
export const missedStep = (
    reason: ScenarioReason,
    durationMs: number | null = null,
    status: number | null = null,
): ScenarioOutcome => ({ stage: "missed", durationMs, status, reason, payment: null })

/** No app is there; `reason` is `sample` when the simulator answered in its place. */
export const unconnectedStep = (reason: "sample" | null = null): ScenarioOutcome => ({
    stage: "unconnected",
    durationMs: null,
    status: null,
    reason,
    payment: null,
})

type Try = WatchedDelivery["attempts"][number]

const lastTries = (deliveries: ReadonlyArray<WatchedDelivery>): Array<Try> =>
    deliveries.flatMap(({ attempts }) => attempts.slice(-1))

/** The slowest of these tries: the deed is through when the last webhook is. */
const slowest = (tries: ReadonlyArray<Try>): number => Math.max(0, ...tries.map(({ durationMs }) => durationMs))

const isAllTaken = (deliveries: ReadonlyArray<WatchedDelivery>): boolean =>
    deliveries.every(({ state }) => state === "delivered")

const takenAtOnce = (deliveries: ReadonlyArray<WatchedDelivery>): ScenarioJudgement => {
    const tries = lastTries(deliveries)
    const failed = tries.find(({ failure }) => failure !== null)
    if (failed) return missedStep("app-error", failed.durationMs, failed.status)
    return isAllTaken(deliveries) ? doneStep(slowest(tries), tries.at(-1)?.status ?? null) : null
}

const notTaken = (deliveries: ReadonlyArray<WatchedDelivery>): ScenarioJudgement => {
    const failed = deliveries.flatMap(({ attempts }) => attempts).find(({ failure }) => failure !== null)
    if (failed) return doneStep(failed.durationMs, failed.status)
    return isAllTaken(deliveries) ? missedStep("no-failure") : null
}

const takenLater = (deliveries: ReadonlyArray<WatchedDelivery>): ScenarioJudgement => {
    const hadFailure = deliveries.some(({ attempts }) => attempts.some(({ failure }) => failure !== null))
    const [last] = lastTries(deliveries.filter(({ attempts }) => attempts.some(({ failure }) => failure !== null)))
    if (isAllTaken(deliveries))
        return hadFailure && last ? doneStep(last.durationMs, last.status) : missedStep("no-failure")
    return deliveries.some(({ state }) => state === "failed")
        ? missedStep("app-error", last?.durationMs ?? null, last?.status ?? null)
        : null
}

const JUDGES: Readonly<
    Record<ScenarioDeliverySign, (deliveries: ReadonlyArray<WatchedDelivery>) => ScenarioJudgement>
> = { answered: takenAtOnce, failed: notTaken, resent: takenLater }

/** How the webhooks of a deed fared, judged by what is expected of them; null while they are still on their way. */
export const deliveryJudgement = (
    what: ScenarioDeliverySign,
    deliveries: ReadonlyArray<WatchedDelivery>,
): ScenarioJudgement => (deliveries.length === 0 ? missedStep("not-sent") : JUDGES[what](deliveries))
