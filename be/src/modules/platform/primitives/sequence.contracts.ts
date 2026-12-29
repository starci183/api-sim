/** One step of a sequence; the next one waits for its answer. */
export type SequenceStep<T> = (item: T) => Promise<void>
