import { Controller, Get, Header, Param, StreamableFile } from "@nestjs/common"
import type { QueryBus } from "@nestjs/cqrs"
import { ApiBearerAuth, ApiDefaultResponse, ApiOkResponse, ApiOperation, ApiProduces } from "@nestjs/swagger"
import { InjectQueryBus } from "@modules/platform/cqrs"
import { ControlApi } from "@modules/platform/simulation"
import { ReadPictureQuery } from "../../application/read-picture.query"
import { ErrorResponse } from "./dto/error.response"

@Controller("_sim/pictures")
@ApiDefaultResponse({ type: ErrorResponse })
@ControlApi()
@ApiBearerAuth()
/** One picture of a shop, with headers that keep it a picture. */
export class ReadPictureController {
    constructor(@InjectQueryBus() private readonly queryBus: QueryBus) {}

    /** One picture of a shop, with headers that keep it a picture. */
    @Get(":id")
    @Header("X-Content-Type-Options", "nosniff")
    @Header("Content-Security-Policy", "default-src 'none'; sandbox")
    @Header("Cache-Control", "private, max-age=31536000, immutable")
    @ApiOperation({ operationId: "control.readPicture" })
    @ApiProduces("image/png", "image/jpeg", "image/webp")
    @ApiOkResponse({ schema: { type: "string", format: "binary" } })
    async readPicture(@Param("id") id: string): Promise<StreamableFile> {
        const picture = await this.queryBus.execute(new ReadPictureQuery({ request: { id } }))
        return new StreamableFile(picture.bytes, { type: picture.type })
    }
}
