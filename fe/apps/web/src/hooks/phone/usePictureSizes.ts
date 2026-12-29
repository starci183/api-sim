"use client"

import { useEffect, useState } from "react"

/** How wide and how high something stands, in pixels. */
export interface PictureSize {
    readonly width: number
    readonly height: number
}

/** What a picture is taken for until it is read: most pictures of a shop lie on their side. */
const UNREAD: PictureSize = { width: 3, height: 2 }

/** How large the pictures at these addresses are of themselves; they are read one after the other, each once. */
export const usePictureSizes = (addresses: ReadonlyArray<string>): ((address: string | null) => PictureSize) => {
    const [sizes, setSizes] = useState<ReadonlyMap<string, PictureSize>>(new Map())
    const next = addresses.find((address) => !sizes.has(address))
    useEffect(() => {
        if (next === undefined) return
        const picture = new Image()
        const keep = (): void => {
            const { naturalWidth: width, naturalHeight: height } = picture
            // one that cannot be read has no size, and a drawing may name none
            const size = width === 0 || height === 0 ? UNREAD : { width, height }
            setSizes((before) => new Map([...before, [next, size]]))
        }
        picture.addEventListener("load", keep)
        picture.addEventListener("error", keep)
        picture.src = next
        return () => {
            picture.removeEventListener("load", keep)
            picture.removeEventListener("error", keep)
        }
    }, [next])
    return (address) => sizes.get(address ?? "") ?? UNREAD
}
