/** What the operation takes. */
export interface SetAppRequest {
    /** The vendor id from the path. */
    readonly vendor: string
    /** The new webhook address and setting values, unchecked here; the service checks them. */
    readonly change: unknown
}
