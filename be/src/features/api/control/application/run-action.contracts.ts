/** What the operation takes. */
export interface RunActionRequest {
    /** The vendor id from the path. */
    readonly vendor: string
    /** The action name from the path, one of the vendor's own. */
    readonly action: string
    /** The body of the call, unchecked here; the action checks it. */
    readonly input: unknown
}
