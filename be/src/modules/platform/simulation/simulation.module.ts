import { Module, type DynamicModule, type Provider } from "@nestjs/common"
import { ControlAccessService } from "./control-access.service"
import { ControlActionService } from "./control-action.service"
import { ControlProfileService } from "./control-profile.service"
import { ControlSetupService } from "./control-setup.service"
import { ControlShopService } from "./control-shop.service"
import { ControlViewService } from "./control-view.service"
import { ControlWorldService } from "./control-world.service"
import {
    CONTROL_ACCESS,
    CONTROL_ACTION,
    CONTROL_PROFILE,
    CONTROL_SETUP,
    CONTROL_SHOP,
    CONTROL_VIEW,
    CONTROL_WORLD,
} from "./control.decorators"
import { RandomHexService } from "./random-hex.service"
import { ShopPictureFiles } from "./shop-picture.adapter"
import { ShopPicturesService } from "./shop-picture.service"
import { SimulatedClockService } from "./simulated-clock.service"
import { SimulationContextsService } from "./simulation-context.service"
import { SIMULATION_OPTIONS } from "./simulation.decorators"
import { SimulationLogService } from "./simulation-log.service"
import { SimulationStoreService } from "./simulation-store.service"
import { ConfigurableModuleClass, OPTIONS_TYPE } from "./simulation.module-definition"
import { StateFile } from "./state-file.adapter"
import { VendorListenersService } from "./vendor-listener.service"
import { VendorListenersProbeService } from "./vendor-listeners-probe.service"
import { VendorOriginsService } from "./vendor-origin.service"
import { VendorRegistryService } from "./vendor-registry.service"
import { VendorRequestsService } from "./vendor-request.service"
import { VendorSeedService } from "./vendor-seed.service"
import { VendorWaitsService } from "./vendor-wait.service"
import { VendorWebhooksService } from "./vendor-webhook.service"
import { WebhookAddressService } from "./webhook-address.service"
import { WebhookAttemptService } from "./webhook-attempt.service"
import { WebhookProbeService } from "./webhook-probe.service"
import { WebhookSenderService } from "./webhook-sender.service"

/** The tokens the control services are injected by, each an alias of its class. */
const CONTROL_ALIASES: Array<Provider> = [
    { provide: CONTROL_ACCESS, useExisting: ControlAccessService },
    { provide: CONTROL_ACTION, useExisting: ControlActionService },
    { provide: CONTROL_PROFILE, useExisting: ControlProfileService },
    { provide: CONTROL_SETUP, useExisting: ControlSetupService },
    { provide: CONTROL_SHOP, useExisting: ControlShopService },
    { provide: CONTROL_VIEW, useExisting: ControlViewService },
    { provide: CONTROL_WORLD, useExisting: ControlWorldService },
]

const PUBLIC = [
    ControlAccessService,
    ControlActionService,
    ControlProfileService,
    ControlSetupService,
    ControlShopService,
    ControlViewService,
    ControlWorldService,
    SimulatedClockService,
    SimulationStoreService,
    WebhookSenderService,
    VendorOriginsService,
]

/** Every service of the engine, for a graph that is built without this module (the vendor harness of the specs). */
export const SIMULATION_SERVICES: Array<Provider> = [
    ...PUBLIC,
    ...CONTROL_ALIASES,
    RandomHexService,
    ShopPictureFiles,
    ShopPicturesService,
    SimulationContextsService,
    SimulationLogService,
    StateFile,
    VendorListenersService,
    VendorRegistryService,
    VendorRequestsService,
    VendorSeedService,
    VendorWaitsService,
    VendorWebhooksService,
    WebhookAddressService,
    WebhookAttemptService,
    WebhookProbeService,
]

@Module({})
/**
 * The engine: one port per vendor, the log, the clock, the modes, the webhooks and the state. It needs the clock, ids,
 * logging, timer, http and errors capabilities, registered globally by the app.
 */
export class SimulationModule extends ConfigurableModuleClass {
    /** Registers the capability once per app. */
    static register(options: typeof OPTIONS_TYPE): DynamicModule {
        const base = super.register(options)
        return {
            ...base,
            // The probe joins readiness, which only an app has: the vendor harness of the specs builds without it.
            providers: [...(base.providers ?? []), ...SIMULATION_SERVICES, VendorListenersProbeService],
            exports: [
                ...PUBLIC,
                CONTROL_ACCESS,
                CONTROL_ACTION,
                CONTROL_PROFILE,
                CONTROL_SETUP,
                CONTROL_SHOP,
                CONTROL_VIEW,
                CONTROL_WORLD,
                SIMULATION_OPTIONS,
                ...(base.exports ?? []),
            ],
        }
    }
}
