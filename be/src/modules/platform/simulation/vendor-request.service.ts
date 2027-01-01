import { Injectable } from "@nestjs/common"
import { InjectClock, type Clock } from "@modules/platform/clock"
import type { InboundAnswer, InboundCall } from "@modules/platform/http"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import { InjectTimer, type Timer } from "@modules/platform/retry"
import { shopOfConnection } from "./connection.policy"
import { isAllowedHost, vendorHost } from "./host-guard.policy"
import { apiEffect, spendMode, type ApiEffect } from "./mode.policy"
import { matchRoute, type RouteMatch } from "./route-match.policy"
import type { SimulationRequest, SimulationResponse, SimulationVendor } from "@modules/platform/simulation-vendor"
import { PICTURE_PATH, pictureHeaders } from "./shop-picture.policy"
import { ShopPicturesService } from "./shop-picture.service"
import { SimulationContextsService } from "./simulation-context.service"
import { InjectSimulationOptions } from "./simulation.decorators"
import { SimulationLogService } from "./simulation-log.service"
import { SimulationLogEvent } from "./simulation.log-events"
import { SimulationStoreService } from "./simulation-store.service"
import type { SimulationOptions } from "./simulation.options"
import { VendorRegistryService } from "./vendor-registry.service"

const FORBIDDEN = 403
const NOT_FOUND = 404

/** Whose call it is: a connection, or null when its credentials are no shop's. */
type CallOwner = string | null

/**
 * A picture a page shows, such as a phone of a preview. Only a browser sends this header and no script can set it, so
 * the call is not the tested app's: it gets no line of the log and spends no fault mode.
 */
const isShownPicture = ({ method, headers }: SimulationRequest): boolean =>
    method === "GET" && headers["sec-fetch-dest"] === "image"

const wire = (response: SimulationResponse): InboundAnswer => {
    const json = response.json === undefined ? null : Buffer.from(JSON.stringify(response.json))
    const body = json ?? Buffer.from(response.body ?? "")
    return {
        status: response.status,
        headers: { ...(json ? { "content-type": "application/json; charset=utf-8" } : {}), ...response.headers },
        body,
    }
}

const requestOf = (call: InboundCall): SimulationRequest => {
    const queryAt = call.target.indexOf("?")
    return {
        method: call.method,
        path: queryAt < 0 ? call.target : call.target.slice(0, queryAt),
        params: {},
        query: new URLSearchParams(queryAt < 0 ? "" : call.target.slice(queryAt + 1)),
        headers: call.headers,
        rawBody: call.rawBody,
    }
}

@Injectable()
/** One call to a vendor port: the Host guard, whose credentials it carries, the route, the mode, the vendor's handler and the log line. */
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
        private readonly pictures: ShopPicturesService,
    ) {}

    /** Answers one call to the port of a vendor. */
    async handle(vendorId: string, call: InboundCall): Promise<InboundAnswer> {
        const started = this.clock.now()
        const vendor = this.registry.get(vendorId)
        const request = requestOf(call)
        const owner = this.ownerOf(vendor, request)
        // A call nobody's credentials fit is refused by the first shop's handlers, in the vendor's own words.
        const connection = owner ?? this.store.connection(vendorId)
        const { mode } = this.store.vendor(vendorId, connection).mode
        const response = await this.answer(vendor, call, request, connection)
        const answer = wire(response)
        if (isShownPicture(request)) return answer
        this.log.add({
            vendor: vendorId,
            shop: owner === null ? "" : shopOfConnection(owner),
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

    /** The connection whose credentials the call carries; a call too broken to tell is nobody's. */
    private ownerOf(vendor: SimulationVendor, request: SimulationRequest): CallOwner {
        // The routes answer with or without a closing slash, so a vendor is asked whose call it is by the path without one.
        const routed = { ...request, path: request.path.replace(/(?<=.)\/+$/u, "") }
        const isOwner = (key: string): boolean => {
            const { state, settings } = this.store.vendor(vendor.id, key)
            const place = this.store.place(vendor.id, shopOfConnection(key))
            return vendor.owns(routed, { state, settings, place })
        }
        try {
            return this.store.connections(vendor.id).find((key) => isOwner(key)) ?? null
        } catch (error) {
            this.logger.error(SimulationLogEvent.HandlerFailed, error, { vendor: vendor.id, method: request.method })
            return null
        }
    }

    private async answer(
        vendor: SimulationVendor,
        call: InboundCall,
        request: SimulationRequest,
        connection: string,
    ): Promise<SimulationResponse> {
        const { publicHost, vendorDomain } = this.options
        const name = vendorHost(vendor.id, vendorDomain)
        const others = name === null ? vendor.realHosts : [...vendor.realHosts, name]
        if (!isAllowedHost({ header: call.headers.host, publicHost, others }))
            return { status: FORBIDDEN, headers: { "content-type": "text/plain" }, body: "Forbidden: unknown Host" }
        try {
            if (request.method === "GET" && request.path.startsWith(PICTURE_PATH)) return await this.picture(request)
            const found = matchRoute(vendor.routes, call.method, request.path)
            if (!found) return vendor.notFound(request)
            return await this.behave(vendor, found, { ...request, params: found.params }, connection)
        } catch (error) {
            this.logger.error(SimulationLogEvent.HandlerFailed, error, { vendor: vendor.id, method: call.method })
            return vendor.serverError(request)
        }
    }

    private async behave(
        vendor: SimulationVendor,
        { route }: RouteMatch<unknown>,
        request: SimulationRequest,
        connection: string,
    ): Promise<SimulationResponse> {
        if (isShownPicture(request)) return await route.handle(request, this.contexts.of(vendor.id, connection))
        const record = this.store.vendor(vendor.id, connection)
        const effect: ApiEffect = apiEffect(record.mode, route.access)
        if (effect.used) record.mode = spendMode(record.mode)
        if (effect.delayed) await this.pause(this.options.slowDelayMs)
        if (effect.failBefore) return vendor.serverError(request)
        if (effect.expired) return vendor.expiredToken(request)
        const response = await route.handle(request, this.contexts.of(vendor.id, connection))
        return effect.failAfter ? vendor.serverError(request) : response
    }

    private async picture(request: SimulationRequest): Promise<SimulationResponse> {
        const found = await this.pictures.find(request.path.slice(PICTURE_PATH.length))
        return found ? { status: 200, headers: pictureHeaders(found), body: found.bytes } : { status: NOT_FOUND }
    }

    private pause(delayMs: number): Promise<void> {
        return new Promise((resolve) => {
            this.timer.schedule(resolve, delayMs)
        })
    }
}
