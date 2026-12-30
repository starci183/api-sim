import { Query } from "@nestjs/cqrs"
import type { AccessKeyPage } from "@modules/domain/access-keys"
import type { ExecuteParams } from "@modules/platform/cqrs"
import type { ListMcpKeysRequest } from "./list-mcp-keys.contracts"

/** Asks for the caller's keys. */
export class ListMcpKeysQuery extends Query<AccessKeyPage> {
    constructor(readonly params: ExecuteParams<ListMcpKeysRequest>) {
        super()
    }
}
