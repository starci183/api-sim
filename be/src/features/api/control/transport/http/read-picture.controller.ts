import { Controller, Get, Header, Param, StreamableFile } from "@nestjs/common"
import type { QueryBus } from "@nestjs/cqrs"
import { ApiBearerAuth, ApiExcludeController } from "@nestjs/swagger"
import { InjectQueryBus } from "@modules/platform/cqrs"
import { ControlApi } from "@modules/platform/simulation"
import { ReadPictureQuery } from "../../application/read-picture.query"

@ApiExcludeController()
@Controller("_sim/pictures")
@ControlApi()
@ApiBearerAuth()
/**
 * One picture of a shop, with headers that keep it a picture. It answers the bytes of a file and no JSON, which is all the OpenAPI
 * document of the REST contract describes, so the document leaves it out; the guide says what it takes and gives.
 */
export class ReadPictureController {
    constructor(@InjectQueryBus() private readonly queryBus: QueryBus) {}

    /** One picture of a shop, with headers that keep it a picture. */
    @Get(":id")
    @Header("X-Content-Type-Options", "nosniff")
    @Header("Content-Security-Policy", "default-src 'none'; sandbox")
    @Header("Cache-Control", "private, max-age=31536000, immutable")
    async readPicture(@Param("id") id: string): Promise<StreamableFile> {
        const picture = await this.queryBus.execute(new ReadPictureQuery({ request: { id } }))
        return new StreamableFile(picture.bytes, { type: picture.type })
    }
}
