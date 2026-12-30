import { Query } from "@nestjs/cqrs"
import type { PublicExecuteParams } from "@modules/platform/cqrs"
import type { ControlShopService } from "@modules/platform/simulation"
import type { ReadPictureRequest } from "./read-picture.contracts"

type ShopPicture = Awaited<ReturnType<ControlShopService["picture"]>>

/** Asks for one kept picture. */
export class ReadPictureQuery extends Query<ShopPicture> {
    constructor(readonly params: PublicExecuteParams<ReadPictureRequest>) {
        super()
    }
}
