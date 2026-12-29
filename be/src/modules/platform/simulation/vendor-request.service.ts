import { Injectable } from "@nestjs/common"
import { InjectClock, type Clock } from "@modules/platform/clock"
import type { InboundAnswer, InboundCall } from "@modules/platform/http"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import { InjectTimer, type Timer } from "@modules/platform/retry"
import { isAllowedHost, vendorHost } from "./host-guard.policy"
import { apiEffect, spendMode, type ApiEffect } from "./mode.policy"
import { matchRoute, type RouteMatch } from "./route-match.policy"
import type { SimulationRequest, SimulationResponse, SimulationVendor } from "./simulation.contracts"
import { SimulationContextsService } from "./simulation-context.service"
import { InjectSimulationOptions } from "./simulation.decorators"
import { SimulationLogService } from "./simulation-log.service"
import { SimulationLogEvent } from "./simulation.log-events"
import { SimulationStoreService } from "./simulation-store.service"
import type { SimulationOptions } from "./simulation.options"
import { VendorRegistryService } from "./vendor-registry.service"

const FORBIDDEN = 403

const wire = (response: SimulationResponse): InboundAnswer => {
    const json = response.json === undefined ? null : Buffer.from(JSON.stringify(response.json))
    const body = json ?? Buffer.from(response.body ?? "")
    return {
        status: response.status,
        headers: { ...(json ? { "content-type": "application/json; charset=utf-8" } : {}), ...response.headers },
        body,
    }
}

@Injectable()
/** One call to a vendor port: the Host guard, the route, the mode, the vendor's handler and the log line. */
export class VendorRequestsService {
    constructor(
        @InjectSimulationOptions() private readonly options: SimulationOptions,
        @InjectClock() private readonly clock: Clock,
        @InjectTimer() private readonly timer: Timer,
        @InjectLogger() private readonly logger: Logger,
        private readonly registry: VendorRegistryService,
        private readonly store: SimulationStoreService,
        private readonly contexts: SimulationContextsService,
        private readonly log: SimulationLogService,
    ) {}

    /** Answers one call to the port of a vendor. */
    async handle(vendorId: string, call: InboundCall): Promise<InboundAnswer> {
        const started = this.clock.now()
        const vendor = this.registry.get(vendorId)
        const { mode } = this.store.vendor(vendorId).mode
        const response = await this.answer(vendor, call)
        const answer = wire(response)
        this.log.add({
            vendor: vendorId,
            kind: "api",
            method: call.method,
            target: call.target,
            status: answer.status,
            durationMs: this.clock.now().getTime() - started.getTime(),
            mode,
            requestHeaders: call.headers,
            requestBody: call.rawBody,
            responseHeaders: answer.headers,
            responseBody: answer.body,
            signedText: null,
            deliveryId: null,
            failure: null,
            ...(response.note === undefined ? {} : { note: response.note }),
        })
        this.store.touch()
        return answer
    }

    private async answer(vendor: SimulationVendor, call: InboundCall): Promise<SimulationResponse> {
        const { publicHost, vendorDomain } = this.options
        const name = vendorHost(vendor.id, vendorDomain)
        const others = name === null ? vendor.realHosts : [...vendor.realHosts, name]
        if (!isAllowedHost({ header: call.headers.host, publicHost, others }))
            return { status: FORBIDDEN, headers: { "content-type": "text/plain" }, body: "Forbidden: unknown Host" }
        const queryAt = call.target.indexOf("?")
        const path = queryAt < 0 ? call.target : call.target.slice(0, queryAt)
        const request: SimulationRequest = {
            method: call.method,
            path,
            params: {},
            query: new URLSearchParams(queryAt < 0 ? "" : call.target.slice(queryAt + 1)),
            headers: call.headers,
            rawBody: call.rawBody,
        }
        try {
            const found = matchRoute(vendor.routes, call.method, path)
            if (!found) return vendor.notFound(request)
            return await this.behave(vendor, found, { ...request, params: found.params })
        } catch (error) {
            this.logger.error(SimulationLogEvent.HandlerFailed, error, { vendor: vendor.id, method: call.method })
            return vendor.serverError(request)
        }
    }

    private async behave(
        vendor: SimulationVendor,
        { route }: RouteMatch<unknown>,
        request: SimulationRequest,
    ): Promise<SimulationResponse> {
        const record = this.store.vendor(vendor.id)
        const effect: ApiEffect = apiEffect(record.mode, route.access)
        if (effect.used) record.mode = spendMode(record.mode)
        if (effect.delayed) await this.pause(this.options.slowDelayMs)
        if (effect.failBefore) return vendor.serverError(request)
        if (effect.expired) return vendor.expiredToken(request)
        const response = await route.handle(request, this.contexts.of(vendor.id))
        return effect.failAfter ? vendor.serverError(request) : response
    }

    private pause(delayMs: number): Promise<void> {
        return new Promise((resolve) => {
            this.timer.schedule(resolve, delayMs)
        })
    }
}
