import { Injectable } from "@nestjs/common"
import { InjectSimActivity, type SimActivityService } from "@modules/platform/sim-activity"
import { ownerFrames } from "./activity-frame.policy"
import { clockOwner, shopOfConnection } from "./connection.policy"
import type { ControlCaller } from "./control-access.contracts"
import { ControlAccessService } from "./control-access.service"
import { SimulationError, SimulationErrorCode } from "./errors/simulation.error"
import { RandomHexService } from "./random-hex.service"
import { SAMPLE_SHOP_COPY, type SimulationShop } from "@modules/platform/simulation-vendor"
import type { ShopInput } from "./shop-input.contracts"
import { inputPictures, newShop, withShopInput, type KeptPictures } from "./shop-input.policy"
import { readShopPicture, SHOP_PICTURE_FAULTS, type ShopPicture } from "./shop-picture.policy"
import { ShopPicturesService } from "./shop-picture.service"
import { sharedPlaceSentence, withPlacesInput } from "./shop-places.policy"
import { givenSecrets, shownShop } from "./shop-secrets.policy"
import { SHOPS_MAX, SHOPS_OF_ALL_MAX, SHOPS_PER_KEY_MAX, SHOPS_PER_PERSON_MAX } from "./shop.policy"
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
        private readonly access: ControlAccessService,
        @InjectSimActivity() private readonly activity: SimActivityService,
    ) {}

    /**
     * The shops of the caller, the first being the one to show; or only the one asked for, so no other is told of. A person
     * who has none yet gets one with the sample data.
     */
    list(caller: ControlCaller, only?: string): Promise<ReadonlyArray<ShownShop>> {
        return Promise.resolve().then(() => {
            if (only !== undefined) {
                this.requireOpenTo(only, caller)
                return [this.shown(this.store.shop(only))]
            }
            const held = this.store.shops().filter((shop) => this.access.isHeldBy(shop, caller))
            return held.length === 0 && this.isStarting(caller)
                ? [this.start(caller)]
                : held.map((shop) => this.shown(shop))
        })
    }

    /** The first shop of the caller; "not found" when there is none. */
    firstOf(caller: ControlCaller): string {
        const first = this.store.shops().find((shop) => this.access.isHeldBy(shop, caller))
        if (first === undefined)
            throw notFound("No such shop: this access key has none yet, make one with create_shop.")
        return first.id
    }

    /** Refuses, as "not found", a shop that is not the caller's. */
    requireOpenTo(id: string, caller: ControlCaller): void {
        if (!this.access.isOpenTo(id, caller)) throw notFound("No such shop.")
    }

    /** Refuses, in the words of an unknown one, a delivery that is not of a shop of the caller. */
    requireDelivery(deliveryId: string, caller: ControlCaller): void {
        const delivery = this.registry
            .all()
            .flatMap(({ id }) => this.store.connections(id).flatMap((key) => this.store.vendor(id, key).deliveries))
            .find((each) => each.id === deliveryId)
        if (delivery === undefined || !this.access.isOpenTo(shopOfConnection(delivery.connection), caller))
            throw notFound(`No delivery "${deliveryId}".`)
    }

    /** Adds one, with new keys at every vendor and nothing in it yet. */
    async create(input: ShopInput, caller: ControlCaller): Promise<ShownShop> {
        const kept = await this.kept(input)
        // Read after the pictures are kept: another call may have changed the shops meanwhile.
        this.requireRoom(caller)
        const settled = this.open(newShop(this.newId(), input), input, caller, kept)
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
        const shop = this.store.shop(id)
        // A call nobody's credentials fit is answered by the first shop, so one that is no person's always stays.
        if (shop.ownerId === undefined && this.store.shops().filter((each) => each.ownerId === undefined).length === 1)
            throw simulationInputError("At least one shop must remain.")
        this.close(shop)
        await this.prune()
        return { status: "ok" }
    }

    /** One kept picture; an id nobody has is refused. */
    async picture(id: string): Promise<ShopPicture> {
        const found = await this.pictures.find(id)
        if (found) return found
        throw new SimulationError({ code: SimulationErrorCode.NotFound, params: { message: "No such picture." } })
    }

    /** A person who comes for the first time; an access key makes its shops itself, and the operators have the sample. */
    private isStarting(caller: ControlCaller): boolean {
        return caller.accessKeyId === undefined && !this.access.isOperator(caller)
    }

    /** The shop a person starts with. It stands before anything is waited for, so two first reads make one shop. */
    private start(caller: ControlCaller): ShownShop {
        this.requireRoom(caller)
        const input = { name: SAMPLE_SHOP_COPY.name }
        return this.open({ ...newShop(this.newId(), input), isSample: true }, input, caller, new Map())
    }

    /** Takes a shop away with its data, its keys and what waits for it. */
    private close(shop: SimulationShop): void {
        const shops = this.store.shops()
        for (const vendor of this.registry.all())
            for (const key of this.store.connections(vendor.id))
                if (shopOfConnection(key) === shop.id) this.clock.drop(clockOwner(vendor.id, key))
        shops.splice(shops.indexOf(shop), 1)
        this.settled("DELETE", `/_sim/shops/${shop.id}`, shop)
        this.tellOwner(shop)
    }

    /**
     * Closes the oldest shop a person started with and never did anything at; they get a new one when they come again. True
     * when there was one.
     */
    private closeUnused(): boolean {
        const unused = this.store.personalShops().find(({ isSample, isUsed }) => isSample === true && !isUsed)
        if (unused !== undefined) this.close(unused)
        return unused !== undefined
    }

    private newId(): string {
        return `s-${this.hex.of(ID_HEX)}`
    }

    /** Puts a new shop in place, with the mark of whose it is. */
    private open(fresh: SimulationShop, input: ShopInput, caller: ControlCaller, kept: KeptPictures): ShownShop {
        const made = this.distinct(this.placed(fresh, input, kept))
        const byKey = caller.accessKeyId === undefined ? {} : { madeByKey: caller.accessKeyId }
        const shop = { ...made, ...this.access.ownerMark(caller), ...byKey }
        this.store.shops().push(shop)
        this.store.keepSecrets(shop.id, givenSecrets(this.registry.all(), input.places))
        const settled = this.settled("POST", "/_sim/shops", shop)
        this.tellOwner(shop)
        return settled
    }

    /** Tells who looks at another shop of the same account that its list changed; everybody's is told of by the log. */
    private tellOwner({ ownerId }: SimulationShop): void {
        if (ownerId === undefined) return
        for (const frame of ownerFrames(this.store.shops(), ownerId)) this.activity.publish(frame)
    }

    /** Refuses one shop more than the simulator, the person or the access key may have. */
    private requireRoom(caller: ControlCaller): void {
        const shops = this.store.shops()
        const { ownerId } = this.access.ownerMark(caller)
        if (ownerId !== undefined && shops.filter((each) => each.ownerId === ownerId).length >= SHOPS_PER_PERSON_MAX)
            throw simulationInputError(
                `You already have ${SHOPS_PER_PERSON_MAX} shops, the most one person may have: delete one first.`,
            )
        const keyId = caller.accessKeyId
        if (keyId !== undefined && shops.filter((each) => each.madeByKey === keyId).length >= SHOPS_PER_KEY_MAX)
            throw simulationInputError(
                `This access key already has ${SHOPS_PER_KEY_MAX} shops, the most it may have: delete one first.`,
            )
        const most = this.access.isShared() ? SHOPS_MAX : SHOPS_OF_ALL_MAX
        if (shops.length >= most && !this.closeUnused())
            throw simulationInputError(`There can be at most ${most} shops.`)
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
