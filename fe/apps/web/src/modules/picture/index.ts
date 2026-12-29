import { SHOP_PICTURE_BYTES, SHOP_PICTURE_TYPES } from "@/modules/config"

/** Why a picked picture is not sent. */
type PictureFault = "type" | "size"

/** What is wrong with a picked picture before it is read, or nothing. */
export const pictureFault = (file: File): PictureFault | null => {
    if (!SHOP_PICTURE_TYPES.includes(file.type)) return "type"
    return file.size > SHOP_PICTURE_BYTES ? "size" : null
}

/** A picture file as the `data:` URL the control API takes. */
export const readAsDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.addEventListener("load", () => {
            if (typeof reader.result === "string") resolve(reader.result)
            else reject(new Error("unreadable picture"))
        })
        reader.addEventListener("error", () => reject(reader.error))
        reader.readAsDataURL(file)
    })
