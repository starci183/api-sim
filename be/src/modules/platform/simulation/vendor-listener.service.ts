import { Injectable, type OnApplicationBootstrap, type OnModuleDestroy } from "@nestjs/common"
import { InjectHttpListener, type HttpListener, type ListeningServer } from "@modules/platform/http"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import { eachInOrder } from "@modules/platform/primitives"
import { SimulationError, SimulationErrorCode } from "./errors/simulation.error"
import type { SimulationVendor } from "@modules/platform/simulation-vendor"
import { InjectSimulationOptions } from "./simulation.decorators"
import { SimulationLogEvent } from "./simulation.log-events"
import type { SimulationOptions } from "./simulation.options"
import { VendorOriginsService } from "./vendor-origin.service"
import { VendorRegistryService } from "./vendor-registry.service"
import { VendorRequestsService } from "./vendor-request.service"

const MAX_BODY_BYTES = 25 * 1024 * 1024
const LOOPBACK = "127.0.0.1"

@Injectable()
/** One listener for each vendor whose API is simulated, from boot until shutdown. */
export class VendorListenersService implements OnApplicationBootstrap, OnModuleDestroy {
    private readonly servers: Array<ListeningServer> = []

    constructor(
        @InjectSimulationOptions() private readonly options: SimulationOptions,
        @InjectHttpListener() private readonly listener: HttpListener,
        @InjectLogger() private readonly logger: Logger,
        private readonly registry: VendorRegistryService,
        private readonly origins: VendorOriginsService,
        private readonly requests: VendorRequestsService,
    ) {}

    /** Binds every vendor port; a port that cannot be bound stops the boot. */
    async onApplicationBootstrap(): Promise<void> {
        const { listen } = this.options
        if (listen !== LOOPBACK)
            this.logger.warn(SimulationLogEvent.ListenOpen, {
                listen,
                warning:
                    "WARNING: SIM_LISTEN is not 127.0.0.1; other machines can reach the simulator and its test keys.",
            })
        await eachInOrder(this.listening(), (vendor) => this.open(vendor.id))
    }

    private listening(): Array<SimulationVendor> {
        return this.registry.all().filter((vendor) => vendor.portOffset !== null)
    }

    private async open(vendorId: string): Promise<void> {
        const server = await this.listener.listen({
            host: this.options.listen,
            port: this.origins.portFor(vendorId),
            maxBodyBytes: MAX_BODY_BYTES,
            onCall: (call) => this.requests.handle(vendorId, call),
        })
        this.servers.push(server)
        this.origins.bind(vendorId, server.port)
        this.logger.info(SimulationLogEvent.VendorListening, { vendor: vendorId, port: server.port })
    }

    /** Rejects unless every vendor port accepts connections before `deadline` passes. */
    assertListening(deadline: AbortSignal): Promise<void> {
        const listening =
            !deadline.aborted &&
            this.servers.length === this.listening().length &&
            this.servers.every((server) => server.isListening())
        if (listening) return Promise.resolve()
        return Promise.reject(
            new SimulationError({
                code: SimulationErrorCode.NotReady,
                params: { message: "A vendor port is not listening." },
            }),
        )
    }

    /** Closes every vendor port. */
    async onModuleDestroy(): Promise<void> {
        await Promise.all(this.servers.splice(0).map((server) => server.close()))
    }
}
