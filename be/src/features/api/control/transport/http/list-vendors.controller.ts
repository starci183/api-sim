import { Controller, Get, Query } from "@nestjs/common"
import type { QueryBus } from "@nestjs/cqrs"
import { ApiBearerAuth, ApiDefaultResponse, ApiOkResponse, ApiOperation } from "@nestjs/swagger"
import { InjectQueryBus } from "@modules/platform/cqrs"
import { ControlApi, PersonDoor, type ControlViewService } from "@modules/platform/simulation"
import { ListVendorsQuery } from "../../application/list-vendors.query"
import { ShopChoiceRequest } from "./dto/shop-choice.request"
import { ErrorResponse } from "./dto/error.response"
import { VendorSummaryResponse } from "./dto/vendor-summary.response"

type VendorSummary = Awaited<ReturnType<ControlViewService["vendors"]>>[number]

@Controller("_sim")
@ApiDefaultResponse({ type: ErrorResponse })
@ControlApi()
@ApiBearerAuth()
/** Every vendor in short. */
export class ListVendorsController {
    constructor(@InjectQueryBus() private readonly queryBus: QueryBus) {}

    /** Every vendor in short. */
    @Get("vendors")
    @PersonDoor("shop")
    @ApiOperation({ operationId: "control.listVendors" })
    @ApiOkResponse({ type: [VendorSummaryResponse] })
    listVendors(@Query() query: ShopChoiceRequest): Promise<Array<VendorSummary>> {
        return this.queryBus.execute(new ListVendorsQuery({ request: { shop: query.shop } }))
    }
}
