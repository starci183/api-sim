const PER_PAGE = 20
const MAX_PER_PAGE = 100

/** One page of a list, and what `meta.pagination` says of it. */
export interface SepayReadPage<T> {
    /** The rows of the page. */
    readonly rows: ReadonlyArray<T>
    /** The paging of the whole list. */
    readonly meta: object
}

/** The number a query parameter holds: null when absent, NaN when it is no whole number of zero or more. */
export const sepayV2Number = (query: URLSearchParams, name: string): number | null => {
    const text = query.get(name)?.trim()
    if (!text) return null
    return /^\d+$/.test(text) ? Number(text) : Number.NaN
}

/** The first parameter that holds something it cannot, as a sentence; empty when all are right. */
export const sepayV2Fault = (
    query: URLSearchParams,
    numbers: ReadonlyArray<string>,
    choices: Readonly<Record<string, ReadonlyArray<string>>>,
): string => {
    const number = [...numbers, "page", "per_page"].find((name) => Number.isNaN(sepayV2Number(query, name)))
    if (number !== undefined) return `${number} must be a whole number.`
    const choice = Object.entries(choices).find(([name, allowed]) => {
        const given = query.get(name)
        return given !== null && !allowed.includes(given)
    })
    if (choice) return `${choice[0]} must be one of: ${choice[1].join(", ")}.`
    const page = sepayV2Number(query, "page")
    const perPage = sepayV2Number(query, "per_page")
    if (page === 0 || perPage === 0 || (perPage ?? 0) > MAX_PER_PAGE)
        return `page starts at 1 and per_page is at most ${MAX_PER_PAGE}.`
    return ""
}

/** The asked page of these rows. */
export const sepayV2Paged = <T>(rows: ReadonlyArray<T>, query: URLSearchParams): SepayReadPage<T> => {
    const page = sepayV2Number(query, "page") ?? 1
    const perPage = sepayV2Number(query, "per_page") ?? PER_PAGE
    const last = Math.max(1, Math.ceil(rows.length / perPage))
    return {
        rows: rows.slice((page - 1) * perPage, page * perPage),
        meta: {
            pagination: {
                total: rows.length,
                per_page: perPage,
                current_page: page,
                last_page: last,
                has_more: page < last,
            },
        },
    }
}

/** A date filter: a date alone covers its whole day at both ends. */
export const sepayV2Within = (time: string, from: string | null, to: string | null): boolean =>
    (!from || time >= from) && (!to || time.slice(0, to.length) <= to)
