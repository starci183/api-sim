import type { GlyphDrawing } from "./drawing"

/** The names of the glyphs below. */
export type TiktokGlyphName = "tiktok/back" | "tiktok/play" | "tiktok/heart" | "tiktok/comment" | "tiktok/share"

/** The glyphs of the short video app. */
export const TIKTOK_GLYPHS: Readonly<Record<TiktokGlyphName, GlyphDrawing>> = {
    "tiktok/back": { width: 24, height: 24, stroke: 2.5, shapes: <path d="m15 4-8 8 8 8" /> },
    "tiktok/play": { width: 56, height: 56, shapes: <path d="M18 11v34l29-17Z" /> },
    "tiktok/heart": {
        width: 36,
        height: 36,
        shapes: (
            <path d="M18 31S4 23 4 13.5C4 9 7.500 6 11.500 6c3 0 5.300 1.700 6.500 4 1.200-2.300 3.500-4 6.500-4 4 0 7.500 3 7.500 7.500C32 23 18 31 18 31Z" />
        ),
    },
    "tiktok/comment": {
        width: 36,
        height: 36,
        shapes: (
            <path d="M18 5C9.700 5 3 10.600 3 17.500c0 6.100 5.300 11.200 12.300 12.300l5.200 3.700.5-3.900C28 28.100 33 23.200 33 17.500 33 10.600 26.300 5 18 5Z" />
        ),
    },
    "tiktok/share": {
        width: 36,
        height: 36,
        shapes: <path d="M20 6 33 18 20 30v-7C11 23 6 25.500 3 31c0-10 5.500-17 17-18Z" />,
    },
}
