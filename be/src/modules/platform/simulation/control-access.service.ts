import { Injectable } from "@nestjs/common"
import type { ControlCaller, ControlViewer, Owned, OwnerMark } from "./control-access.contracts"
import { InjectSimulationOptions } from "./simulation.decorators"
import type { SimulationOptions } from "./simulation.options"
import { SimulationStoreService } from "./simulation-store.service"

@Injectable()
/**
 * Whose a shop or a made-up person is, and who may do what concerns everybody. On a shared installation nothing has an
 * owner and every person is an operator; elsewhere each person has what they made, and operators are named.
 */
export class ControlAccessService {
    constructor(
        @InjectSimulationOptions() private readonly options: SimulationOptions,
        private readonly store: SimulationStoreService,
    ) {}

    /** True where everybody sees and changes the same shops. */
    isShared(): boolean {
        return this.options.operators === "everyone"
    }

    /** True for a person who may change what everybody has; an access key never may. */
    isOperator({ id, accessKeyId }: ControlCaller): boolean {
        if (accessKeyId !== undefined) return false
        return this.options.operators === "everyone" || this.options.operators.includes(id)
    }

    /** True for what is the caller's own: what a key made, what belongs to a person; what belongs to nobody is the operators'. */
    isHeldBy({ ownerId, madeByKey }: Owned, caller: ControlCaller): boolean {
        if (caller.accessKeyId !== undefined) return madeByKey === caller.accessKeyId
        return ownerId === undefined || this.isShared() ? this.isOperator(caller) : ownerId === caller.id
    }

    /** True when the shop exists and the caller may open it: their own, or any for an operator. */
    isOpenTo(shopId: string, caller: ControlCaller): boolean {
        const shop = this.store.shops().find(({ id }) => id === shopId)
        if (shop === undefined) return false
        return this.isHeldBy(shop, caller) || this.isOperator(caller)
    }

    /** The mark of a thing the caller makes; what an operator makes belongs to nobody, as the built-in shop and people do. */
    ownerMark(caller: ControlCaller): OwnerMark {
        return this.isShared() || this.isOperator(caller) ? {} : { ownerId: caller.id }
    }

    /** What the screens need to know of the person. */
    viewer(caller: ControlCaller): Promise<ControlViewer> {
        return Promise.resolve({
            id: caller.id,
            isOperator: this.isOperator(caller),
            isShared: this.isShared(),
        })
    }
}
