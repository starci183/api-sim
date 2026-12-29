import { QueryHandler } from "@nestjs/cqrs"
import { InjectAccessKeysService, type AccessKeysService, type AccessKeyPage } from "@modules/domain/access-keys"
import { ICQRSHandler } from "@modules/platform/cqrs"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import { ListMcpKeysQuery } from "./list-mcp-keys.query"

@QueryHandler(ListMcpKeysQuery)
/** Asks for the caller's keys. */
export class ListMcpKeysHandler extends ICQRSHandler<ListMcpKeysQuery, AccessKeyPage> {
    constructor(
        @InjectLogger() logger: Logger,
        @InjectAccessKeysService() private readonly keys: AccessKeysService,
    ) {
        super(logger)
    }

    protected override process(query: ListMcpKeysQuery): Promise<AccessKeyPage> {
        return this.keys.list(query.params.principal.id, query.params.request.page)
    }
}
