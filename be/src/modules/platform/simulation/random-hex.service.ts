import { Injectable } from "@nestjs/common"
import { InjectIds, type Ids } from "@modules/platform/ids"

@Injectable()
/** Random lower-case hex made from the Ids port, for test keys, tokens and ids. */
export class RandomHexService {
    constructor(@InjectIds() private readonly ids: Ids) {}

    /** A hex string of exactly this length. */
    of(length: number): string {
        let text = ""
        while (text.length < length) text += this.ids.next().replaceAll(/[^0-9a-f]/g, "")
        return text.slice(0, length)
    }
}
