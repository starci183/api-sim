import { Injectable, type CanActivate, type ExecutionContext } from "@nestjs/common"
import type { Reflector } from "@nestjs/core"
import type { Request } from "express"
import { InjectReflector } from "@modules/platform/composition"
import { requestOf } from "@modules/platform/http-security"
import { isRecord } from "@modules/platform/primitives"
import type { ControlCaller } from "./control-access.contracts"
import { ControlAccessService } from "./control-access.service"
import { CONTROL_API, KEY_DOOR, PERSON_DOOR, type ShopDoor } from "./control-api.decorators"
import { ControlShopService } from "./control-shop.service"
import { SimulationError, SimulationErrorCode } from "./errors/simulation.error"
import { simulationInputError } from "./simulation-input.mapper"

const notFound = (): SimulationError =>
    new SimulationError({ code: SimulationErrorCode.NotFound, params: { message: "No such shop." } })

const forOperators = (): SimulationError =>
    new SimulationError({
        code: SimulationErrorCode.Forbidden,
        params: {
            message: "Only an operator of this installation may do this, for it changes the simulator for everybody.",
        },
    })

/** The shop a request names where the door looks for it. */
const namedShop = (door: ShopDoor, { params, query, body }: Request): unknown => {
    if (door === "id") return params.id
    if (door === "body") return isRecord(body) ? body.shop : undefined
    return query[door === "own" ? "only" : door]
}

@Injectable()
/**
 * Keeps a caller to the shops that are theirs: a person to their own, an access key to those it made. An operator passes
 * everywhere. A door is closed until it is marked: `@KeyDoor` opens it to both, `@PersonDoor` to a person alone. Another's
 * shop is "not found", so the answer tells nothing of it.
 */
export class ControlAccessGuard implements CanActivate {
    constructor(
        @InjectReflector() private readonly reflector: Reflector,
        private readonly access: ControlAccessService,
        private readonly shops: ControlShopService,
    ) {}

    /** Admits an operator anywhere, a person and a key to their own shops. */
    canActivate(context: ExecutionContext): boolean {
        const targets = [context.getHandler(), context.getClass()]
        if (this.reflector.getAllAndOverride<boolean | undefined>(CONTROL_API, targets) !== true) return true
        const request = requestOf(context)
        const caller = request.principal
        // a public door, or one with a credential of its own, which holds its callers itself
        if (caller === undefined || this.access.isOperator(caller)) return true
        const keyDoor = this.reflector.getAllAndOverride<ShopDoor | undefined>(KEY_DOOR, targets)
        if (caller.accessKeyId !== undefined) {
            if (keyDoor === undefined) throw notFound()
            return this.admit(keyDoor, request, caller)
        }
        const door = keyDoor ?? this.reflector.getAllAndOverride<ShopDoor | undefined>(PERSON_DOOR, targets)
        if (door === undefined) throw forOperators()
        return this.admit(door, request, caller)
    }

    private admit(door: ShopDoor, request: Request, caller: ControlCaller): true {
        if (door === "none") return true
        if (door === "delivery") {
            const delivery: unknown = request.params.id
            this.shops.requireDelivery(typeof delivery === "string" ? delivery : "", caller)
            return true
        }
        const named = namedShop(door, request)
        // a door that answers the caller's own shops still says "not found" when it is asked about another one
        if (door === "own" && named === undefined) return true
        if (named === undefined && caller.accessKeyId === undefined)
            throw simulationInputError("Name one of your shops: here each person has shops of their own.")
        if (typeof named !== "string" || !this.access.isOpenTo(named, caller)) throw notFound()
        return true
    }
}
