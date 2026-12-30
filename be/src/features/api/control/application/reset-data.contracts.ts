/** What the operation takes. */
export interface ResetDataRequest {
    /** The vendor to put back to its sample data; absent resets all, the profiles and the clock. */
    readonly vendor?: string | undefined
    /** The shop to put back; absent means the first for one vendor, else every shop. */
    readonly shop?: string | undefined
}
