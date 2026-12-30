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
import { SHOPS_MAX } from "./shop.policy"
import { SimulatedClockService } from "./simulated-clock.service"
import { simulationInputError } from "./simulation-input.mapper"
import { SimulationLogService } from "./simulation-log.service"
import { SimulationStoreService } from "./simulation-store.service"
import type { Done } from "./simulation-runtime.contracts"
import type { ShownShop } from "./simulation-view.contracts"
import { VendorRegistryService } from "./vendor-registry.service"

const ID_HEX = 12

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

    /** Every shop, the first being the one meant wherever none is named; or only the one asked for, so no other is told of. */
    list(only?: string): Promise<ReadonlyArray<ShownShop>> {
        return Promise.resolve().then(() =>
            (only === undefined ? this.store.shops() : [this.store.shop(only)]).map((shop) => this.shown(shop)),
        )
    }

    /** Adds one, with new keys at every vendor and nothing in it yet. */
    async create(input: ShopInput): Promise<ShownShop> {
        const kept = await this.kept(input)
        // Read after the pictures are kept: another call may have changed the shops meanwhile.
        const shops = this.store.shops()
        if (shops.length >= SHOPS_MAX) throw simulationInputError(`There can be at most ${SHOPS_MAX} shops.`)
        const shop = this.distinct(this.placed(newShop(`s-${this.hex.of(ID_HEX)}`, input, kept), input, kept))
        shops.push(shop)
        this.store.keepSecrets(shop.id, givenSecrets(this.registry.all(), input.places))
        const settled = this.settled("POST", "/_sim/shops", shop)
        await this.prune()
        return settled
    }

    /** Changes the given fields of one; what one place shows changes at no other. */
    async update(id: string, input: ShopInput): Promise<ShownShop> {
        this.store.shop(id)
        const kept = await this.kept(input)
        const shops = this.store.shops()
        const changed = this.distinct(this.placed(withShopInput(this.store.shop(id), input, kept), input, kept))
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

    /** The shop with its accounts at the vendors that declare the form of one. */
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
