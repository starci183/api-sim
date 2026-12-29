import type { GlyphDrawing } from "./drawing"

/** The names of the glyphs below. */
export type GoogleGlyphName = "google/back" | "google/star"

/** The glyphs of the map app. */
export const GOOGLE_GLYPHS: Readonly<Record<GoogleGlyphName, GlyphDrawing>> = {
    "google/back": { width: 20, height: 20, stroke: 2, shapes: <path d="M17 10H3.5m6-6-6 6 6 6" /> },
    "google/star": {
        width: 24,
        height: 24,
        shapes: <path d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5-5.9-3.2-5.9 3.2 1.2-6.5-4.8-4.6 6.6-.9Z" />,
    },
}
