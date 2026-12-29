/** A query parameter as `URLSearchParams.get` gives it. */
export type QueryParameter = string | null

/** The number a parameter writes, or null. */
export type ParameterNumber = number | null

/** The parts of a list parameter, or null. */
export type ParameterList = ReadonlyArray<string> | null

/** The test one id passes or fails. */
export type IdTest = (id: number) => boolean
