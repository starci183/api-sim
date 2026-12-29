import { Injectable, type CanActivate, type ExecutionContext } from "@nestjs/common"
import type { Reflector } from "@nestjs/core"
import type { Request } from "express"
import { InjectReflector } from "@modules/platform/composition"
import { CONTROL_API } from "./control-api.decorators"
import { originRefusal } from "./control-origin.policy"
import { SimulationError, SimulationErrorCode } from "./errors/simulation.error"
import { InjectSimulationOptions } from "./simulation.decorators"
import type { SimulationOptions } from "./simulation.options"

@Injectable()
/** Guards the control API against a page of another site and a foreign Host; every other door passes. */
export class ControlOriginGuard implements CanActivate {
    constructor(
        @InjectReflector() private readonly reflector: Reflector,
        @InjectSimulationOptions() private readonly options: SimulationOptions,
    ) {}

    /** Admits a program or the screens to a control door; anything else is forbidden. */
    canActivate(context: ExecutionContext): boolean {
        const targets = [context.getHandler(), context.getClass()]
        if (this.reflector.getAllAndOverride<boolean | undefined>(CONTROL_API, targets) !== true) return true
        const { headers } = context.switchToHttp().getRequest<Request>()
        const site = headers["sec-fetch-site"]
        const refusal = originRefusal(
            { origin: headers.origin, fetchSite: Array.isArray(site) ? site.join(", ") : site, host: headers.host },
            this.options,
        )
        if (refusal === null) return true
        throw new SimulationError({ code: SimulationErrorCode.Forbidden, params: { message: refusal } })
    }
}
