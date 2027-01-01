import { Injectable } from "@nestjs/common"
import { InjectSimActivity, type SimActivityService } from "@modules/platform/sim-activity"
import { actionFrame } from "./activity-frame.policy"
import { shopOfConnection } from "./connection.policy"
import { shownDelivery } from "./control-view.service"
import { SimulationError, SimulationErrorCode } from "./errors/simulation.error"
import type { SimulationActionResult } from "@modules/platform/simulation-vendor"
import type { SimulationDelivery } from "./simulation-view.contracts"
import { SimulationContextsService } from "./simulation-context.service"
import { SimulationLogService } from "./simulation-log.service"
import type { ConnectionChoice, StoredDelivery } from "./simulation-runtime.contracts"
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
        @InjectSimActivity() private readonly activity: SimActivityService,
    ) {}

    /** Runs the named action of a vendor at one shop, the first when none is named. */
    async run(
        vendorId: string,
        name: string,
        input: unknown,
        choice: ConnectionChoice = {},
    ): Promise<SimulationActionResult> {
        const action = this.registry.get(vendorId).actions.find((candidate) => candidate.name === name)
        if (!action)
            throw new SimulationError({
                code: SimulationErrorCode.NotFound,
                params: { message: `No action "${name}" at "${vendorId}".` },
            })
        const connection = this.store.connection(vendorId, choice)
        const result = await action.run(input, this.contexts.of(vendorId, connection))
        this.store.touch()
        const shop = shopOfConnection(connection)
        this.log.control(vendorId, "POST", `/_sim/${vendorId}/${name}`, input, shop)
        this.activity.publish(actionFrame({ vendor: vendorId, shop }, name, result.result))
        return result
    }

    /** Sends one delivery again now. */
    async replay(deliveryId: string): Promise<SimulationDelivery> {
        const delivery = await this.sender.replay(deliveryId)
        const { webhook } = this.registry.get(delivery.vendor)
        const shop = shopOfConnection(delivery.connection)
        return shownDelivery(this.stored(delivery), webhook?.retryDelaysMs ?? [], (text) => this.log.mask(text, shop))
    }

    /** The delivery as it is kept now; a reset while it was sent may have dropped it. */
    private stored(delivery: StoredDelivery): StoredDelivery {
        const { id, vendor, connection } = delivery
        if (!this.store.has(vendor, connection)) return delivery
        return this.store.vendor(vendor, connection).deliveries.find((each) => each.id === id) ?? delivery
    }
}
