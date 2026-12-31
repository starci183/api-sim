import { Controller, Get, Param, Query } from "@nestjs/common"
import type { QueryBus } from "@nestjs/cqrs"
import { ApiBearerAuth, ApiDefaultResponse, ApiOkResponse, ApiOperation } from "@nestjs/swagger"
import { InjectQueryBus } from "@modules/platform/cqrs"
import { ControlApi, KeyDoor, type SimulationVendorView } from "@modules/platform/simulation"
import { ReadVendorQuery } from "../../application/read-vendor.query"
import { ConnectionRequest } from "./dto/connection.request"
import { ErrorResponse } from "./dto/error.response"
import { VendorViewResponse } from "./dto/vendor-view.response"

@Controller("_sim/state")
@ApiDefaultResponse({ type: ErrorResponse })
@ControlApi()
@ApiBearerAuth()
/** Everything about one vendor. */
export class ReadVendorController {
    constructor(@InjectQueryBus() private readonly queryBus: QueryBus) {}

    /** Everything about one vendor. */
    @Get(":vendor")
    @KeyDoor("shop")
    @ApiOperation({ operationId: "control.readVendor" })
    @ApiOkResponse({ type: VendorViewResponse })
    readVendor(@Param("vendor") vendor: string, @Query() choice: ConnectionRequest): Promise<SimulationVendorView> {
        return this.queryBus.execute(new ReadVendorQuery({ request: { vendor, choice } }))
    }
}
