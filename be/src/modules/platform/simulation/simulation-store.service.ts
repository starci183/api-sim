import { Injectable, type OnApplicationShutdown } from "@nestjs/common"
import { InjectClock, type Clock } from "@modules/platform/clock"
import { InjectLogger, type Logger } from "@modules/platform/logging"
import { InjectTimer, type CancelTimer, type Timer } from "@modules/platform/retry"
import { connectionId, partOfConnection, partsOf, shopOfConnection } from "./connection.policy"
import { SimulationError, SimulationErrorCode } from "./errors/simulation.error"
import { SEED_PROFILES } from "./profile.policy"
import type {
    SimulationOpening,
    SimulationPlace,
    SimulationShop,
    SimulationProfile,
    SimulationVendor,
} from "@modules/platform/simulation-vendor"
import { placeOf, withPlaces } from "./shop-places.policy"
import { keptSecrets, secretValues, withSecrets } from "./shop-secrets.policy"
import { SAMPLE_SHOP, SAMPLE_SHOP_ID } from "./shop.policy"
import { InjectSimulationOptions } from "./simulation.decorators"
import { SimulationLogEvent } from "./simulation.log-events"
import type {
    ConnectionChoice,
    LoadedWorld,
    ResetChoice,
    ShopSecrets,
    StoredSecrets,
    StoreDocument,
    VendorConnections,
    VendorRecord,
} from "./simulation-runtime.contracts"
import type { SimulationOptions } from "./simulation.options"
import { StateFile } from "./state-file.adapter"
import { readDocument } from "./state-upgrade.policy"
import { VendorRegistryService } from "./vendor-registry.service"
import { VendorSeedService } from "./vendor-seed.service"
import { contentAt, NO_CONTENT } from "./world-time.policy"

const notFound = (message: string): SimulationError =>
    new SimulationError({ code: SimulationErrorCode.NotFound, params: { message } })

/** The people and shops a world consists of. */
export interface StoredWorld {
    /** The people. */
    readonly profiles: Array<SimulationProfile>
    /** The shops, the first one first. */
    readonly shops: Array<SimulationShop>
    /** The file a reset returns to, or null for the built-in sample. */
    readonly world: LoadedWorld | null
}

/** The loaded world, or null for the built-in sample. */
export type WorldInUse = LoadedWorld | null

/** What a file says of one connection; what it leaves out stays. */
export interface GivenConnection {
    /** Where the webhooks go. */
    readonly webhookUrl?: string
    /** Keys and choices by setting. */
    readonly values: Readonly<Record<string, string>>
}

/** What a file says of the connections of one vendor. */
export interface GivenConnections {
    readonly [connection: string]: GivenConnection
}

/** The settings a file brings along, by vendor and connection; they win over those that were there. */
export interface GivenSettings {
    readonly [vendor: string]: GivenConnections
}

@Injectable()
/** The whole state of the simulator, in memory; a change is written after a short pause and at shutdown. */
export class SimulationStoreService implements OnApplicationShutdown {
    private readonly document: StoreDocument
    private pending: CancelTimer | null = null
    private writing: Promise<void> = Promise.resolve()

    constructor(
        @InjectSimulationOptions() private readonly options: SimulationOptions,
        @InjectClock() private readonly clock: Clock,
        @InjectTimer() private readonly timer: Timer,
        @InjectLogger() private readonly logger: Logger,
        private readonly file: StateFile,
        private readonly registry: VendorRegistryService,
        private readonly seed: VendorSeedService,
    ) {
        this.document = this.load()
        this.document.shops = this.document.shops.map((shop) => withPlaces(registry.all(), shop))
        for (const vendor of registry.all()) this.settle(vendor)
        this.touch()
    }

    /** The record of one connection of a vendor, the first shop's when none is named; changed in place, `touch` after a change. */
    vendor(id: string, connection: string = this.connection(id)): VendorRecord {
        const vendor = this.registry.get(id)
        const record = this.document.vendors[id]?.[connection]
        if (record) return record
        if (!this.connections(id).includes(connection)) throw notFound(`No shop "${connection}" at "${id}".`)
        return this.reseed(vendor, connection)
    }

    /** True while the connection exists; work that ran while its shop was deleted asks before it goes on. */
    has(id: string, connection: string): boolean {
        return this.document.vendors[id]?.[connection] !== undefined
    }

    /** Every connection of a vendor, in the order of the shops. */
    connections(id: string): Array<string> {
        const vendor = this.registry.get(id)
        return this.document.shops.flatMap((shop) => this.connectionsOf(vendor, shop))
    }

    /** The connection a caller means; a shop or an account that does not exist is refused. */
    connection(id: string, choice: ConnectionChoice = {}): string {
        const vendor = this.registry.get(id)
        const shop = this.shop(choice.shop)
        const parts = partsOf(vendor, shop)
        const account = shop.bankAccounts.find((each) => each.id === choice.account)
        if (choice.account !== undefined && !account)
            throw notFound(`No bank account "${choice.account}" at the shop "${shop.id}".`)
        const part = parts.find((each) => each === account?.connection) ?? parts[0] ?? ""
        return connectionId(shop.id, part)
    }

    /** The shops, changed in place; the vendors hear of it through `settleAll`. */
    shops(): StoreDocument["shops"] {
        return this.document.shops
    }

    /** One shop, the first that is no person's when none is named; one that does not exist is refused. */
    shop(id?: string): SimulationShop {
        const shop = this.document.shops.find((each) =>
            id === undefined ? each.ownerId === undefined : each.id === id,
        )
        if (!shop) throw notFound(`No shop "${id ?? ""}".`)
        return shop
    }

    /** The account of a shop at a vendor with its secrets among the fields: for that vendor's own code, never for an answer. */
    place(vendorId: string, shopId: string): SimulationPlace {
        const place = placeOf(this.shop(shopId), vendorId)
        return place && withSecrets(this.registry.get(vendorId), place, this.document.secrets[shopId]?.[vendorId])
    }

    /** The secrets of one shop by vendor, to tell which are set. */
    secretsOf(shopId: string): ShopSecrets {
        return this.document.secrets[shopId] ?? {}
    }

    /** Every secret of these shops, for the log to hide. */
    secretValues(shopIds: ReadonlyArray<string>): Array<string> {
        return shopIds.flatMap((id) => secretValues(this.secretsOf(id)))
    }

    /** Keeps the secrets given for one shop; an empty one is taken away. */
    keepSecrets(shopId: string, given: ShopSecrets): void {
        this.document.secrets = keptSecrets(this.document.shops, this.document.secrets, { [shopId]: given })
        this.touch()
    }

    /** The people, changed in place. */
    profiles(): StoreDocument["profiles"] {
        return this.document.profiles
    }

    /** Who may come to a shop: everybody's people, and those of the account the shop belongs to. */
    peopleOf(shopId: string): ReadonlyArray<SimulationProfile> {
        const { ownerId } = this.shop(shopId)
        return this.document.profiles.filter(
            (each) => each.ownerId === undefined || each.ownerId === ownerId || this.isShared(),
        )
    }

    /** The shops of persons, where each has their own: what changes everything else leaves them as they are. */
    personalShops(): ReadonlyArray<SimulationShop> {
        return this.isShared() ? [] : this.document.shops.filter(({ ownerId }) => ownerId !== undefined)
    }

    /** Marks the shop a person starts with as used, so it is not closed to make room. */
    markUsed(shopId: string): void {
        const { shops } = this.document
        const index = shops.findIndex(({ id, isSample, isUsed }) => id === shopId && isSample === true && !isUsed)
        const shop = shops[index]
        if (shop !== undefined) shops.splice(index, 1, { ...shop, isUsed: true })
    }

    /** The world a reset returns to, or null for the built-in sample. */
    world(): WorldInUse {
        return this.document.world
    }

    /** True when any part of the state names this text, such as the id of a picture. */
    mentions(text: string): boolean {
        return JSON.stringify(this.document).includes(text)
    }

    /** After a change of the shops: opens the connections that are new, closes those that are gone, shows the new names. */
    settleAll(): void {
        this.document.secrets = keptSecrets(this.document.shops, this.document.secrets)
        for (const vendor of this.registry.all()) this.settle(vendor)
        this.touch()
    }

    /** Back to the loaded world, or to the sample data; the keys and the tokens given to the app stay. */
    reset(choice: ResetChoice = {}): void {
        const { vendor, shop } = choice
        const { world, shops } = this.document
        if (vendor === undefined && shop === undefined) {
            const own = new Set(this.personalShops())
            const everybodys = shops.filter((each) => !own.has(each))
            this.replace(
                world ? this.storedWorld(world) : { profiles: [...SEED_PROFILES], shops: everybodys, world: null },
            )
            return
        }
        const id = this.shop(shop).id
        const vendors = vendor === undefined ? this.registry.all() : [this.registry.get(vendor)]
        for (const each of vendors) for (const key of this.connectionsOf(each, this.shop(id))) this.reseed(each, key)
        this.touch()
    }

    /**
     * Puts another world in place of this one. A shop that keeps its id keeps its owner, keys, tokens and secrets; the shops
     * and people of persons, where each has their own, stay as they are.
     */
    replace(world: StoredWorld, given: GivenSettings = {}, givenSecrets: StoredSecrets = {}): void {
        const shops = world.shops.map((shop) => this.keptOwner(withPlaces(this.registry.all(), shop)))
        // Everything is made before anything is put in place, so a vendor that cannot open a shop changes nothing.
        const vendors = Object.fromEntries(
            this.registry.all().map((vendor) => {
                const old = this.document.vendors[vendor.id] ?? {}
                const fresh = shops.flatMap((shop) =>
                    this.connectionsOf(vendor, shop).map((key) => {
                        const record = this.seed.fresh(vendor, this.opening(vendor, shop, key, world), old[key])
                        const said = given[vendor.id]?.[key]
                        const settings = {
                            webhookUrl: said?.webhookUrl ?? record.settings.webhookUrl,
                            values: { ...record.settings.values, ...said?.values },
                        }
                        return [key, { ...record, settings }] as const
                    }),
                )
                return [vendor.id, Object.fromEntries(fresh)]
            }),
        )
        const own = this.personalShops()
        const isOwn = (key: string): boolean => own.some(({ id }) => id === shopOfConnection(key))
        for (const [id, connections] of Object.entries(vendors))
            for (const [key, record] of Object.entries(this.document.vendors[id] ?? {}))
                if (isOwn(key)) connections[key] = record
        const people = this.isShared() ? [] : this.document.profiles.filter(({ ownerId }) => ownerId !== undefined)
        const all = [...shops, ...own]
        const secrets = keptSecrets(all, this.document.secrets, givenSecrets)
        const profiles = [...world.profiles, ...people]
        Object.assign(this.document, { ...world, profiles, shops: all, vendors, secrets })
        this.touch()
    }

    /** What a loaded world puts in place. */
    storedWorld(world: LoadedWorld): StoredWorld {
        return { profiles: [...world.people], shops: world.shops.map(({ shop }) => shop), world }
    }

    /** Asks for a save soon. */
    touch(): void {
        if (this.options.dataDir === null || this.pending !== null) return
        this.pending = this.timer.schedule(() => {
            void this.flush()
        }, this.options.saveDelayMs)
    }

    /** Writes now. */
    async flush(): Promise<void> {
        this.pending?.()
        this.pending = null
        const folder = this.options.dataDir
        if (folder === null) return
        this.writing = this.writing.then(async () => {
            try {
                await this.file.write(folder, JSON.stringify(this.document))
            } catch (error) {
                this.logger.error(SimulationLogEvent.StateUnsaved, error)
            }
        })
        await this.writing
    }

    /** Writes the state before the process stops, so the pause of `touch` loses nothing. */
    async onApplicationShutdown(): Promise<void> {
        await this.flush()
    }

    private isShared(): boolean {
        return this.options.operators === "everyone"
    }

    /** The shop with the marks of the one that has its id now: a file says nothing of whose a shop is. */
    private keptOwner(shop: SimulationShop): SimulationShop {
        const old = this.document.shops.find(({ id }) => id === shop.id)
        return {
            ...shop,
            ...(old?.ownerId === undefined ? {} : { ownerId: old.ownerId }),
            ...(old?.madeByKey === undefined ? {} : { madeByKey: old.madeByKey }),
        }
    }

    private connectionsOf(vendor: SimulationVendor, shop: SimulationShop): Array<string> {
        return partsOf(vendor, shop).map((part) => connectionId(shop.id, part))
    }

    /** What a connection opens with: what the loaded file tells, the sample at the built-in shop and at the one a person starts with, else nothing yet. */
    private opening(
        vendor: SimulationVendor,
        shop: SimulationShop,
        connection: string,
        world: StoredWorld,
    ): SimulationOpening {
        const told = world.world?.shops.find((each) => each.shop.id === shop.id)?.content
        const people = new Set(world.profiles.map((person) => person.id))
        const isSample = shop.isSample === true || (world.world === null && shop.id === SAMPLE_SHOP_ID)
        return {
            shop,
            place: placeOf(shop, vendor.id),
            part: partOfConnection(connection),
            content: isSample ? "sample" : contentAt(told ?? NO_CONTENT, this.clock.now(), people),
        }
    }

    private reseed(vendor: SimulationVendor, connection: string): VendorRecord {
        const shop = this.shop(shopOfConnection(connection))
        const connections: VendorConnections = (this.document.vendors[vendor.id] ??= {})
        const record = this.seed.fresh(
            vendor,
            this.opening(vendor, shop, connection, this.document),
            connections[connection],
        )
        connections[connection] = record
        return record
    }

    /** Makes the connections of a vendor those of the shops there are, each showing its shop as it is now. */
    private settle(vendor: SimulationVendor): void {
        const old = this.document.vendors[vendor.id] ?? {}
        const wanted = this.connections(vendor.id)
        this.document.vendors[vendor.id] = Object.fromEntries(
            wanted.flatMap((key) => {
                const record = old[key]
                return record ? [[key, record]] : []
            }),
        )
        for (const key of wanted) {
            const record = this.vendor(vendor.id, key)
            const shop = this.shop(shopOfConnection(key))
            // A file of an older release lacks the parts of the data that release did not have.
            if (old[key]) this.seed.complete(vendor, this.opening(vendor, shop, key, this.document), record)
            vendor.dress?.(record.state, shop, placeOf(shop, vendor.id))
        }
    }

    private load(): StoreDocument {
        const found: ReturnType<StateFile["read"]> =
            this.options.dataDir === null ? { kind: "missing" } : this.file.read(this.options.dataDir)
        const document = found.kind === "read" ? readDocument(found.value) : null
        if (document) return this.settled(document)
        if (found.kind !== "missing")
            this.logger.warn(SimulationLogEvent.StateCorrupted, { folder: this.options.dataDir })
        return { version: 2, profiles: [...SEED_PROFILES], shops: [SAMPLE_SHOP], world: null, vendors: {}, secrets: {} }
    }

    /** Queued work is not saved, so a delivery that was waiting when the process stopped has failed. */
    private settled(document: StoreDocument): StoreDocument {
        for (const record of Object.values(document.vendors).flatMap((connections) => Object.values(connections))) {
            for (const delivery of record.deliveries) {
                if (delivery.state === "delivered") continue
                delivery.state = "failed"
                delivery.nextAttemptAt = null
            }
        }
        return document
    }
}
