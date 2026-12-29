import type { SequenceStep } from "./sequence.contracts"

/** Runs `step` for each item, one after the other: the next starts when the one before answered. */
export const eachInOrder = <T>(items: Iterable<T>, step: SequenceStep<T>): Promise<void> =>
    [...items].reduce((chain, item) => chain.then(() => step(item)), Promise.resolve())
