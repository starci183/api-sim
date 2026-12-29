import { Controller, Get, Header, Param, StreamableFile } from "@nestjs/common"
import type { QueryBus } from "@nestjs/cqrs"
import { ApiDefaultResponse, ApiExtension, ApiOkResponse, ApiOperation, ApiProduces } from "@nestjs/swagger"
import { Public, PublicReason } from "@modules/domain/identity"
import { InjectQueryBus } from "@modules/platform/cqrs"
import { ReadPictureQuery } from "../../application/read-picture.query"
import { ErrorResponse } from "./dto/error.response"

@Controller("_sim/pictures")
@ApiDefaultResponse({ type: ErrorResponse })
/**
 * One picture of a shop, with headers that keep it a picture. Anybody may read it who has its address, as at the vendors: an
 * `<img>` and the server of an app send no token. The address holds a random id, and nothing here lists ids.
 */
export class ReadPictureController {
    constructor(@InjectQueryBus() private readonly queryBus: QueryBus) {}

    /** One picture of a shop, with headers that keep it a picture. */
    @Get(":id")
    @Header("X-Content-Type-Options", "nosniff")
    @Header("Content-Security-Policy", "default-src 'none'; sandbox")
    @Header("Cache-Control", "public, max-age=31536000, immutable")
    @ApiOperation({ operationId: "control.readPicture", security: [] })
    @ApiExtension("x-public-reason", "public-asset")
    @Public({ reason: PublicReason.PublicAsset })
    @ApiProduces("image/png", "image/jpeg", "image/webp")
    @ApiOkResponse({ schema: { type: "string", format: "binary" } })
    async readPicture(@Param("id") id: string): Promise<StreamableFile> {
        const picture = await this.queryBus.execute(new ReadPictureQuery({ request: { id } }))
        return new StreamableFile(picture.bytes, { type: picture.type })
    }
}
