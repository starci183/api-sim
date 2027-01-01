import { Controller, Get, Query } from "@nestjs/common"
import type { QueryBus } from "@nestjs/cqrs"
import { ApiBearerAuth, ApiDefaultResponse, ApiOkResponse, ApiOperation } from "@nestjs/swagger"
import { CurrentPrincipal } from "@modules/domain/identity"
import { InjectQueryBus, type Principal } from "@modules/platform/cqrs"
import { ControlApi, KeyDoor, type ControlShopService } from "@modules/platform/simulation"
import { ListShopsQuery } from "../../application/list-shops.query"
import { ShopListRequest } from "./dto/shop-list.request"
import { ErrorResponse } from "./dto/error.response"
import { ShopResponse } from "./dto/shop.response"

type SimulationShop = Awaited<ReturnType<ControlShopService["update"]>>

@Controller("_sim/shops")
@ApiDefaultResponse({ type: ErrorResponse })
@ControlApi()
@ApiBearerAuth()
/** The shops of the caller, or the one named alone. */
export class ListShopsController {
    constructor(@InjectQueryBus() private readonly queryBus: QueryBus) {}

    /** The shops of the caller, or the one named alone. */
    @Get()
    @KeyDoor("own")
    @ApiOperation({ operationId: "control.listShops" })
    @ApiOkResponse({ type: [ShopResponse] })
    listShops(
        @Query() query: ShopListRequest,
        @CurrentPrincipal() principal: Principal,
    ): Promise<ReadonlyArray<SimulationShop>> {
        const request = { only: query.only, caller: principal }
        return this.queryBus.execute(new ListShopsQuery({ request }))
    }
}
