/** What the operation takes. */
export interface ListShopsRequest {
    /** Only this shop; every one when absent. */
    readonly only?: string | undefined
    /** The access key that asks; absent for a signed-in person. */
    readonly keyId?: string | undefined
}
