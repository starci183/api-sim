import type { AccessKeyPageQuery } from "@modules/domain/access-keys"

/** What the operation takes. */
export interface ListMcpKeysRequest {
    /** Which page. */
    readonly page: AccessKeyPageQuery
}
