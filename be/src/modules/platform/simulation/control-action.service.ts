import { Injectable } from "@nestjs/common"
import { shownDelivery } from "./control-view.service"
import { SimulationError, SimulationErrorCode } from "./errors/simulation.error"
import type { SimulationActionResult, SimulationDelivery } from "./simulation.contracts"
import { SimulationContextsService } from "./simulation-context.service"
import { SimulationLogService } from "./simulation-log.service"
import { SimulationStoreService } from "./simulation-store.service"
import { VendorRegistryService } from "./vendor-registry.service"
import { WebhookSenderService } from "./webhook-sender.service"

@Injectable()
/** What a person or a test does: an action of a vendor, or a webhook sent again. */
export class ControlActionService {
    constructor(
        private readonly registry: VendorRegistryService,
        private readonly store: SimulationStoreService,
        private readonly contexts: SimulationContextsService,
        private readonly sender: WebhookSenderService,
        private readonly log: SimulationLogService,
    ) {}

    /** Runs the named action of a vendor. */
    async run(vendorId: string, name: string, input: unknown): Promise<SimulationActionResult> {
        const action = this.registry.get(vendorId).actions.find((candidate) => candidate.name === name)
        if (!action)
            throw new SimulationError({
                code: SimulationErrorCode.NotFound,
                params: { message: `No action "${name}" at "${vendorId}".` },
            })
        const result = await action.run(input, this.contexts.of(vendorId))
        this.store.touch()
        this.log.control(vendorId, "POST", `/_sim/${vendorId}/${name}`, input)
        return result
    }

    /** Sends one delivery again now. */
    async replay(deliveryId: string): Promise<SimulationDelivery> {
        const delivery = await this.sender.replay(deliveryId)
        const stored = this.store.vendor(delivery.vendor).deliveries.find((candidate) => candidate.id === delivery.id)
        const { retryDelaysMs } = this.registry.get(delivery.vendor).webhook
        return shownDelivery(stored ?? delivery, retryDelaysMs, (text) => this.log.mask(text))
    }
}
