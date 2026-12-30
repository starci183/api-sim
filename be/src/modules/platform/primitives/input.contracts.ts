import type { OutcomeErrorClass } from "@starci/common"

/** What a reader makes of a body: the value it takes, or that it takes none. */
type Read<T> = { readonly success: true; readonly data: T } | { readonly success: false }

/** Reads a body of unknown shape. */
interface BodyReader<T> {
    /** The value the body holds, or that it holds none. */
    readonly safeParse: (input: unknown) => Read<T>
}

/** How the body of an action is read, and how one that cannot be is refused. */
export interface InputReading<T, C extends string> {
    /** The reader of the body. */
    readonly reader: BodyReader<T>
    /** The shape to send, as the refusal says it. */
    readonly shape: string
    /** The code of the refusal. */
    readonly code: C
    /** The error of the capability that reads. */
    readonly raises: OutcomeErrorClass<C>
}
