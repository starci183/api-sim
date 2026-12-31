import { Injectable } from "@nestjs/common"
import { clockOwner, shopOfConnection } from "./connection.policy"
import { SimulationError, SimulationErrorCode } from "./errors/simulation.error"
import { RandomHexService } from "./random-hex.service"
import type { SimulationShop } from "@modules/platform/simulation-vendor"
import type { ShopInput } from "./shop-input.contracts"
import { inputPictures, newShop, withShopInput, type KeptPictures } from "./shop-input.policy"
import { readShopPicture, SHOP_PICTURE_FAULTS, type ShopPicture } from "./shop-picture.policy"
import { ShopPicturesService } from "./shop-picture.service"
import { sharedPlaceSentence, withPlacesInput } from "./shop-places.policy"
import { givenSecrets, shownShop } from "./shop-secrets.policy"
import { SHOPS_MAX, SHOPS_PER_KEY_MAX } from "./shop.policy"
import { SimulatedClockService } from "./simulated-clock.service"
import { simulationInputError } from "./simulation-input.mapper"
import { SimulationLogService } from "./simulation-log.service"
import { SimulationStoreService } from "./simulation-store.service"
import type { Done } from "./simulation-runtime.contracts"
import type { ShownShop } from "./simulation-view.contracts"
import { VendorRegistryService } from "./vendor-registry.service"

const ID_HEX = 12

const notFound = (message: string): SimulationError =>
    new SimulationError({ code: SimulationErrorCode.NotFound, params: { message } })

@Injectable()
/** The invented shops, each with a connection of its own at every vendor; at least one stays. */
export class ControlShopService {
    constructor(
        private readonly registry: VendorRegistryService,
        private readonly store: SimulationStoreService,
        private readonly pictures: ShopPicturesService,
        private readonly clock: SimulatedClockService,
        private readonly log: SimulationLogService,
        private readonly hex: RandomHexService,
    ) {}

    /**
     * Every shop, the first being the one meant wherever none is named; or only the one asked for, so no other is told of.
     * An access key is told of the shops it made alone.
     */
    list(only?: string, keyId?: string): Promise<ReadonlyArray<ShownShop>> {
        return Promise.resolve().then(() =>
            (only === undefined ? this.store.shops() : [this.store.shop(only)])
                .filter((shop) => keyId === undefined || shop.madeByKey === keyId)
                .map((shop) => this.shown(shop)),
        )
    }

    /** True when the shop exists and this access key made it. */
    isMadeBy(id: string, keyId: string): boolean {
        return this.store.shops().some((shop) => shop.id === id && shop.madeByKey === keyId)
    }

    /** The first shop the key made; "not found" when it has none. */
    firstOf(keyId: string): string {
        const first = this.store.shops().find((shop) => shop.madeByKey === keyId)
        if (first === undefined)
            throw notFound("No such shop: this access key has none yet, make one with create_shop.")
        return first.id
    }

    /** Refuses, as "not found", a shop the key did not make. */
    requireMadeBy(id: string, keyId: string): void {
        if (!this.isMadeBy(id, keyId)) throw notFound("No such shop.")
    }

    /** Refuses, in the words of an unknown one, a delivery that is not of a shop the key made. */
    requireDelivery(deliveryId: string, keyId: string): void {
        const delivery = this.registry
            .all()
            .flatMap(({ id }) => this.store.connections(id).flatMap((key) => this.store.vendor(id, key).deliveries))
            .find((each) => each.id === deliveryId)
        if (delivery === undefined || !this.isMadeBy(shopOfConnection(delivery.connection), keyId))
            throw notFound(`No delivery "${deliveryId}".`)
    }

    /** Adds one, with new keys at every vendor and nothing in it yet. */
    async create(input: ShopInput, keyId?: string): Promise<ShownShop> {
        const kept = await this.kept(input)
        // Read after the pictures are kept: another call may have changed the shops meanwhile.
        const shops = this.store.shops()
        if (shops.length >= SHOPS_MAX) throw simulationInputError(`There can be at most ${SHOPS_MAX} shops.`)
        if (keyId !== undefined && shops.filter((each) => each.madeByKey === keyId).length >= SHOPS_PER_KEY_MAX)
            throw simulationInputError(
                `This access key already has ${SHOPS_PER_KEY_MAX} shops, the most it may have: delete one first.`,
            )
        const made = this.distinct(this.placed(newShop(`s-${this.hex.of(ID_HEX)}`, input), input, kept))
        const shop = keyId === undefined ? made : { ...made, madeByKey: keyId }
        shops.push(shop)
        this.store.keepSecrets(shop.id, givenSecrets(this.registry.all(), input.places))
        const settled = this.settled("POST", "/_sim/shops", shop)
        await this.prune()
        return settled
    }

    /** Changes the given fields of one; what one vendor shows changes at no other. */
    async update(id: string, input: ShopInput): Promise<ShownShop> {
        this.store.shop(id)
        const kept = await this.kept(input)
        const shops = this.store.shops()
        const changed = this.distinct(this.placed(withShopInput(this.store.shop(id), input), input, kept))
        shops.splice(
            shops.findIndex((shop) => shop.id === id),
            1,
            changed,
        )
        this.store.keepSecrets(id, givenSecrets(this.registry.all(), input.places))
        const settled = this.settled("PATCH", `/_sim/shops/${id}`, changed)
        await this.prune()
        return settled
    }

    /** Removes one with its data and keys; webhooks that still wait for it are dropped. */
    async remove(id: string): Promise<Done> {
        const shops = this.store.shops()
        const shop = this.store.shop(id)
        if (shops.length === 1) throw simulationInputError("At least one shop must remain.")
        for (const vendor of this.registry.all())
            for (const key of this.store.connections(vendor.id))
                if (shopOfConnection(key) === id) this.clock.drop(clockOwner(vendor.id, key))
        shops.splice(shops.indexOf(shop), 1)
        this.settled("DELETE", `/_sim/shops/${id}`, shop)
        await this.prune()
        return { status: "ok" }
    }

    /** One kept picture; an id nobody has is refused. */
    async picture(id: string): Promise<ShopPicture> {
        const found = await this.pictures.find(id)
        if (found) return found
        throw new SimulationError({ code: SimulationErrorCode.NotFound, params: { message: "No such picture." } })
    }

    /** Removes the pictures nothing names any more. */
    private prune(): Promise<void> {
        return this.pictures.prune((id) => this.store.mentions(id))
    }

    /** Checks every picture of an input before the first is kept. */
    private async kept(input: ShopInput): Promise<KeptPictures> {
        const read = [...new Set(inputPictures(input))].map((url) => {
            const picture = readShopPicture(url)
            if (!picture.ok) throw simulationInputError(SHOP_PICTURE_FAULTS[picture.fault])
            return { url, picture: picture.picture }
        })
        const ids = await Promise.all(read.map(({ picture }) => this.pictures.keep(picture)))
        return new Map(read.map(({ url }, index) => [url, ids[index] ?? ""]))
    }

    /** The shop with its accounts at the vendors. */
    private placed(shop: SimulationShop, input: ShopInput, kept: KeptPictures): SimulationShop {
        return withPlacesInput(this.registry.all(), shop, input.places, kept)
    }

    /** A bank account number leads to one shop, and so does what a vendor knows a shop by. */
    private distinct(shop: SimulationShop): SimulationShop {
        const others = this.store.shops().filter((each) => each.id !== shop.id)
        const shared = sharedPlaceSentence(this.registry.all(), shop, others)
        if (shared !== null) throw simulationInputError(shared)
        const taken = new Set(others.flatMap((each) => each.bankAccounts.map((account) => account.number)))
        const double = shop.bankAccounts.find((account) => taken.has(account.number))
        if (double) throw simulationInputError(`Another shop already has the bank account ${double.number}.`)
        return shop
    }

    private settled(method: string, target: string, shop: SimulationShop): ShownShop {
        this.store.settleAll()
        this.log.control("", method, target, { id: shop.id, name: shop.name }, shop.id)
        return this.shown(shop)
    }

    /** What anybody may see of it. */
    private shown(shop: SimulationShop): ShownShop {
        return shownShop(this.registry.all(), shop, this.store.secretsOf(shop.id))
    }
}
