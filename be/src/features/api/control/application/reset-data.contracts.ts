/** What the operation takes. */
export interface ResetDataRequest {
    /** The vendor to put back to its sample data; absent resets all, the profiles and the clock. */
    readonly vendor?: string | undefined
}
