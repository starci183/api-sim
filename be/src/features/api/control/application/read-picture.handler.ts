import { QueryHandler } from "@nestjs/cqrs"
import { ICQRSHandler } from "@modules/platform/cqrs"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import { type ControlShopService, InjectControlShopService } from "@modules/platform/simulation"
import { ReadPictureQuery } from "./read-picture.query"

type ShopPicture = Awaited<ReturnType<ControlShopService["picture"]>>

@QueryHandler(ReadPictureQuery)
/** Asks for one kept picture. */
export class ReadPictureHandler extends ICQRSHandler<ReadPictureQuery, ShopPicture> {
    constructor(
        @InjectLogger() logger: Logger,
        @InjectControlShopService() private readonly shops: ControlShopService,
    ) {
        super(logger)
    }

    protected override process(query: ReadPictureQuery): Promise<ShopPicture> {
        return this.shops.picture(query.params.request.id)
    }
}
