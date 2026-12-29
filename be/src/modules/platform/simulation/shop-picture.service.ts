import { Injectable } from "@nestjs/common"
import { checkedShopPicture, SHOP_PICTURE_ID, shopPictureId, type ShopPicture } from "./shop-picture.policy"
import { ShopPictureFiles, type PictureBytes } from "./shop-picture.adapter"
import { InjectSimulationOptions } from "./simulation.decorators"
import type { SimulationOptions } from "./simulation.options"

/** A kept picture, or null when there is none with that id. */
export type KeptPicture = ShopPicture | null

@Injectable()
/** The pictures of the shops, kept with the simulator's data. An id is made from the bytes, so one picture is kept once. */
export class ShopPicturesService {
    private readonly memory = new Map<string, Buffer>()
    /** Kept, but not yet seen in the state: whoever keeps a picture names it a moment later. */
    private readonly recent = new Set<string>()

    constructor(
        @InjectSimulationOptions() private readonly options: SimulationOptions,
        private readonly files: ShopPictureFiles,
    ) {}

    /** Keeps a picture and answers its id. */
    async keep(picture: ShopPicture): Promise<string> {
        const id = shopPictureId(picture)
        this.recent.add(id)
        if (this.options.dataDir === null) this.memory.set(id, picture.bytes)
        else await this.files.write(this.options.dataDir, id, picture.bytes)
        return id
    }

    /** One kept picture. The bytes are checked again: a file put into the folder by hand is served as a picture or not at all. */
    async find(id: string): Promise<KeptPicture> {
        if (!SHOP_PICTURE_ID.test(id)) return null
        const bytes = await this.bytesOf(id)
        if (bytes === null) return null
        const read = checkedShopPicture(bytes)
        return read.ok ? read.picture : null
    }

    /** Removes every picture `isUsed` does not know, except one kept just now that nothing names yet. */
    async prune(isUsed: (id: string) => boolean): Promise<void> {
        const folder = this.options.dataDir
        const ids = folder === null ? [...this.memory.keys()] : await this.files.list(folder)
        const unused = ids.filter((id) => SHOP_PICTURE_ID.test(id) && !isUsed(id) && !this.recent.has(id))
        for (const id of this.recent) if (isUsed(id)) this.recent.delete(id)
        for (const id of unused) this.memory.delete(id)
        if (folder !== null) await Promise.all(unused.map((id) => this.files.remove(folder, id)))
    }

    private bytesOf(id: string): Promise<PictureBytes> {
        const folder = this.options.dataDir
        return folder === null ? Promise.resolve(this.memory.get(id) ?? null) : this.files.read(folder, id)
    }
}
