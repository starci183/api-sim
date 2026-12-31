import { Injectable, type CanActivate, type ExecutionContext } from "@nestjs/common"
import type { Reflector } from "@nestjs/core"
import { InjectReflector } from "@modules/platform/composition"
import { requestOf } from "@modules/platform/http-security"
import { CONTROL_API, KEY_DOOR, type KeyDoorShop } from "./control-api.decorators"
import { ControlShopService } from "./control-shop.service"
import { SimulationError, SimulationErrorCode } from "./errors/simulation.error"

const notFound = (): SimulationError =>
    new SimulationError({ code: SimulationErrorCode.NotFound, params: { message: "No such shop." } })

@Injectable()
/**
 * Keeps an access key to the shops it made. A signed-in person passes. A key finds a control door only where the door is
 * marked `@KeyDoor`, and there only for its own shop; everything else is "not found", so it learns nothing of the rest.
 */
export class ControlKeyGuard implements CanActivate {
    constructor(
        @InjectReflector() private readonly reflector: Reflector,
        private readonly shops: ControlShopService,
    ) {}

    /** Admits a person anywhere, and a key to its own shops. */
    canActivate(context: ExecutionContext): boolean {
        const targets = [context.getHandler(), context.getClass()]
        if (this.reflector.getAllAndOverride<boolean | undefined>(CONTROL_API, targets) !== true) return true
        const request = requestOf(context)
        const keyId = request.principal?.accessKeyId
        if (keyId === undefined) return true
        const door = this.reflector.getAllAndOverride<KeyDoorShop | undefined>(KEY_DOOR, targets)
        if (door === undefined) throw notFound()
        if (door === "none") return true
        if (door === "delivery") {
            const delivery: unknown = request.params.id
            this.shops.requireDelivery(typeof delivery === "string" ? delivery : "", keyId)
            return true
        }
        // a door that answers the key's own shops still says "not found" when it is asked about another one
        if (door === "own" && request.query.only === undefined) return true
        const asked = door === "own" ? "only" : door
        const named: unknown = asked === "id" ? request.params.id : request.query[asked]
        if (typeof named !== "string" || !this.shops.isMadeBy(named, keyId)) throw notFound()
        return true
    }
}
