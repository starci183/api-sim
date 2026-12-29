import { GLYPH_INK } from "./classNames"
import type { GlyphDrawing } from "./drawing"

/** The names of the glyphs below. */
export type MetaGlyphName =
    | "meta/call"
    | "meta/video"
    | "meta/mic"
    | "meta/camera"
    | "meta/picture"
    | "meta/sticker"
    | "meta/search"
    | "meta/more"
    | "meta/globe"
    | "meta/thumb"
    | "meta/thumb-on"
    | "meta/comment"
    | "meta/share"
    | "meta/badge"
    | "meta/verified"
    | "meta/close"
    | "meta/send"
    | "meta/message"

/** The glyphs of Instagram and of a Facebook Page. */
export const META_GLYPHS: Readonly<Record<MetaGlyphName, GlyphDrawing>> = {
    "meta/call": {
        width: 24,
        height: 24,
        stroke: 1.8,
        shapes: (
            <path d="M6.5 3.5h3l1.5 4.500-2 1.500a11.500 11.500 0 0 0 5.500 5.500l1.500-2 4.500 1.500v3c0 1.100-.9 2-2 2A16.500 16.500 0 0 1 4.500 5.500c0-1.100.9-2 2-2Z" />
        ),
    },
    "meta/video": {
        width: 26,
        height: 24,
        stroke: 1.8,
        shapes: (
            <>
                <rect x="2.500" y="5.500" width="14.500" height="13" rx="3.500" />
                <path d="m17 10.500 6.500-3.500v10L17 13.500" />
            </>
        ),
    },
    "meta/mic": {
        width: 24,
        height: 24,
        stroke: 1.8,
        shapes: (
            <>
                <rect x="9" y="2.500" width="6" height="11.500" rx="3" />
                <path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3.500" />
            </>
        ),
    },
    "meta/camera": {
        width: 24,
        height: 24,
        stroke: 1.8,
        shapes: (
            <>
                <path d="M4 8h3.200l1.600-2.500h6.400L16.800 8H20a1.200 1.200 0 0 1 1.200 1.200v9A1.200 1.200 0 0 1 20 19.400H4a1.200 1.200 0 0 1-1.200-1.200v-9A1.200 1.200 0 0 1 4 8Z" />
                <circle cx="12" cy="13.500" r="3.400" />
            </>
        ),
    },
    "meta/picture": {
        width: 24,
        height: 24,
        stroke: 1.8,
        shapes: (
            <>
                <rect x="3" y="4" width="18" height="16" rx="4" />
                <circle cx="9" cy="9.500" r="1.600" />
                <path d="m4.500 18 5.500-5 4 3.500 2.500-2 4.500 4" />
            </>
        ),
    },
    "meta/sticker": {
        width: 24,
        height: 24,
        stroke: 1.8,
        shapes: (
            <>
                <path d="M12 3a9 9 0 0 0 0 18c1 0 1.500-.4 1.500-1.500 0-3 3-6 6-6 1.100 0 1.500-.5 1.500-1.500a9 9 0 0 0-9-9Z" />
                <path d="M8.500 14.500c.8 1 1.800 1.500 3 1.500" />
                <circle cx="8.500" cy="10" r=".6" />
                <circle cx="14.500" cy="9" r=".6" />
            </>
        ),
    },
    "meta/search": {
        width: 24,
        height: 24,
        stroke: 2,
        shapes: (
            <>
                <circle cx="10.500" cy="10.500" r="6.500" />
                <path d="m15.500 15.500 5 5" />
            </>
        ),
    },
    "meta/more": {
        width: 24,
        height: 24,
        shapes: (
            <>
                <circle cx="5" cy="12" r="2" />
                <circle cx="12" cy="12" r="2" />
                <circle cx="19" cy="12" r="2" />
            </>
        ),
    },
    "meta/globe": {
        width: 13,
        height: 13,
        stroke: 1.1,
        shapes: (
            <>
                <circle cx="6.500" cy="6.500" r="5.500" />
                <path d="M1 6.500h11M6.500 1c-3.500 3.500-3.500 7.500 0 11M6.500 1c3.500 3.500 3.500 7.500 0 11" />
            </>
        ),
    },
    "meta/thumb": {
        width: 24,
        height: 24,
        stroke: 1.7,
        shapes: (
            <path d="M7.5 10.5v10H4.5a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1Zm0 0 3.6-6.4c.4-.8 1.200-1.300 2-1.100 1.200.3 1.900 1.400 1.700 2.600L14.200 9h4.300c1.500 0 2.600 1.400 2.200 2.900l-1.700 6.800c-.3 1.100-1.300 1.800-2.4 1.800H7.500" />
        ),
    },
    "meta/thumb-on": {
        width: 24,
        height: 24,
        shapes: (
            <path d="M7.5 10.5v10H4.5a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1Zm0 0 3.6-6.4c.4-.8 1.200-1.300 2-1.100 1.200.3 1.900 1.400 1.700 2.600L14.200 9h4.300c1.500 0 2.600 1.400 2.200 2.900l-1.700 6.800c-.3 1.100-1.300 1.800-2.4 1.800H7.500Z" />
        ),
    },
    "meta/comment": {
        width: 24,
        height: 24,
        stroke: 1.7,
        shapes: (
            <path d="M12 3.800c-5 0-8.800 3.400-8.800 7.800 0 2.300 1 4.300 2.700 5.700L5 21l4.200-2.100c.9.200 1.800.4 2.800.4 5 0 8.800-3.400 8.800-7.700S17 3.800 12 3.800Z" />
        ),
    },
    "meta/share": {
        width: 24,
        height: 24,
        stroke: 1.7,
        shapes: (
            <path d="M13.500 5.500 20.500 12l-7 6.500V15C9 15 5.800 16.500 3.500 19.500 4 14 7.500 9.500 13.500 9Z" />
        ),
    },
    "meta/badge": {
        width: 18,
        height: 18,
        shapes: (
            <>
                <circle cx="9" cy="9" r="9" className={GLYPH_INK.blue} fill="currentColor" />
                <path
                    className={GLYPH_INK.white}
                    fill="currentColor"
                    d="M5 8h1.600v5.200H5Zm2.400 0L9.200 4.700c.6-.6 1.500-.1 1.400.7L10.3 7.600h2.200c.8 0 1.4.7 1.2 1.500l-.8 3.200c-.1.5-.6.9-1.2.9H7.4Z"
                />
            </>
        ),
    },
    "meta/verified": {
        width: 16,
        height: 16,
        shapes: (
            <>
                <path d="m8 .3 1.9 1.5 2.4-.2.7 2.3 2 1.400-.8 2.300.8 2.300-2 1.400-.7 2.300-2.400-.2L8 15.700l-1.9-1.500-2.4.2-.7-2.300-2-1.400.8-2.300L1 6.100l2-1.400.7-2.300 2.400.2Z" />
                <path
                    fill="none"
                    className={GLYPH_INK.white}
                    stroke="currentColor"
                    strokeWidth="1.6"
                    d="m4.900 8.100 2.100 2.100 4.100-4.300"
                />
            </>
        ),
    },
    "meta/close": {
        width: 24,
        height: 24,
        stroke: 2,
        shapes: <path d="m6 6 12 12M18 6 6 18" />,
    },
    "meta/send": {
        width: 24,
        height: 24,
        shapes: (
            <path d="M3.300 4.200c-.5-.9.4-1.900 1.400-1.500l16 7.800c.9.5.9 1.800 0 2.200l-16 7.800c-1 .5-1.900-.6-1.400-1.500L6.500 13l7-1-7-1Z" />
        ),
    },
    "meta/message": {
        width: 24,
        height: 24,
        shapes: (
            <path d="M12 2.500c-5.400 0-9.500 4-9.500 9.200 0 2.700 1.100 5 3 6.600v3.400l3.200-1.700c1 .3 2.100.4 3.300.4 5.400 0 9.500-4 9.500-9.200S17.400 2.500 12 2.500Zm1 11.800-2.500-2.600-4.700 2.600 5.200-5.500 2.500 2.600 4.700-2.600Z" />
        ),
    },
}
