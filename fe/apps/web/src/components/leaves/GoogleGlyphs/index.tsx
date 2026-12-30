import type { GlyphDrawing } from "@/modules/types"

/** The names of these glyphs. */
export type GoogleGlyphName = "google/back" | "google/star" | "google/store"

/** The glyphs of the map app. */
export const GoogleGlyphs: Readonly<Record<GoogleGlyphName, GlyphDrawing>> = {
    "google/back": { width: 20, height: 20, stroke: 2, shapes: <path d="M17 10H3.5m6-6-6 6 6 6" /> },
    "google/store": {
        width: 24,
        height: 24,
        stroke: 1.5,
        shapes: <path d="M4 10v10h16V10M3 10l1.5-6h15L21 10a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0ZM10 20v-5h4v5" />,
    },
    "google/star": {
        width: 24,
        height: 24,
        shapes: <path d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5-5.9-3.2-5.9 3.2 1.2-6.5-4.8-4.6 6.6-.9Z" />,
    },
}
