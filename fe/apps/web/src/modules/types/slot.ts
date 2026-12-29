/** The flags no member of `DataSlot` sets: reading one is allowed and gives `undefined`. */
interface Unset {
    readonly isLoading?: undefined
    readonly isError?: undefined
    readonly isForbidden?: undefined
    readonly isEmpty?: undefined
    readonly isValidating?: undefined
}

/** The status of one read, a union over the flags so an impossible mix cannot be built. */
export type DataSlot<T> =
    | (Omit<Unset, "isLoading"> & { readonly isLoading: true })
    | (Omit<Unset, "isForbidden"> & { readonly isForbidden: true })
    | (Omit<Unset, "isError"> & { readonly isError: true })
    | (Omit<Unset, "isEmpty" | "isValidating"> & { readonly isEmpty: true; readonly isValidating?: boolean })
    | (Omit<Unset, "isValidating"> & { readonly items: T; readonly isValidating?: boolean })

/** The resolved copy of the status recipe for one region. */
export interface SlotLabels {
    readonly empty: string
    readonly forbidden: string
    readonly error: string
    readonly retry: string
}
