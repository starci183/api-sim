import { Injectable } from "@nestjs/common"
import { InjectRawSender, type RawSender } from "@modules/platform/http"
import { InjectSimulationOptions } from "./simulation.decorators"
import type { SimulationOptions } from "./simulation.options"
import { VendorRegistryService } from "./vendor-registry.service"
import { isRealHost, mayReceive, REFUSAL_SENTENCES, webhookHost } from "./webhook-address.policy"

/** Whether a webhook may go to an address: the IP to connect to, or why not. */
export type AddressCheck =
    | { readonly ok: true; readonly address: string }
    | { readonly ok: false; readonly unresolvable: boolean; readonly sentence: string }

const refused = (reason: keyof typeof REFUSAL_SENTENCES): AddressCheck => ({
    ok: false,
    unresolvable: reason === "unresolvable",
    sentence: REFUSAL_SENTENCES[reason],
})

@Injectable()
/** The guard of every webhook: never a real vendor, and this machine only unless the host was listed. */
export class WebhookAddressService {
    constructor(
        @InjectSimulationOptions() private readonly options: SimulationOptions,
        @InjectRawSender() private readonly sender: RawSender,
        private readonly registry: VendorRegistryService,
    ) {}

    /** Judges the address the name resolves to now; the caller connects to that address and no other. */
    async check(url: string): Promise<AddressCheck> {
        const read = webhookHost(url)
        if ("refusal" in read) return refused(read.refusal)
        if (isRealHost(read.host, this.registry.realHosts())) return refused("real")
        const addresses = await this.addressesOf(read.host)
        const [first] = addresses
        if (first === undefined) return refused("unresolvable")
        const reach = { allowedHosts: this.options.webhookHosts, isPublic: this.options.vendorDomain !== undefined }
        if (!mayReceive(read.host, addresses, reach)) return refused("elsewhere")
        return { ok: true, address: first }
    }

    private async addressesOf(host: string): Promise<Array<string>> {
        const [resolved] = await Promise.allSettled([this.sender.resolve(host)])
        return resolved.status === "fulfilled" ? resolved.value : []
    }
}
