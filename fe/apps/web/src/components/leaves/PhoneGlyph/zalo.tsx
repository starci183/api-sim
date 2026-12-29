import type { GlyphDrawing } from "./drawing"
import { GLYPH_INK } from "./classNames"

const PICTURE_PAINT_ID = "zalo-glyph-picture"

/** The names of the glyphs below. */
export type ZaloGlyphName =
    | "zalo/back"
    | "zalo/verified"
    | "zalo/info"
    | "zalo/call"
    | "zalo/menu"
    | "zalo/follow"
    | "zalo/open"
    | "zalo/heart"
    | "zalo/sticker"
    | "zalo/more"
    | "zalo/record"
    | "zalo/picture"
    | "zalo/send"

/** The glyphs of the Zalo chat. */
export const ZALO_GLYPHS: Readonly<Record<ZaloGlyphName, GlyphDrawing>> = {
    "zalo/back": { width: 11, height: 17, stroke: 1.4, shapes: <path d="M9.8 0.9 1.2 8.5 9.8 16.1" /> },
    "zalo/verified": {
        width: 17,
        height: 17,
        shapes: (
            <>
                <path
                    className={GLYPH_INK.white}
                    d="M8.5 0.3 10.9 1.6 13.7 1.5 14.9 4 17 5.9 16.4 8.6 17 11.2 14.9 13 13.7 15.5 10.9 15.4 8.5 16.7 6.1 15.4 3.3 15.5 2.1 13 0 11.2 0.6 8.6 0 5.9 2.1 4 3.3 1.5 6.1 1.6Z"
                    fill="currentColor"
                    stroke="currentColor"
                    strokeWidth="0.4"
                    strokeLinejoin="round"
                />
                <path
                    className={GLYPH_INK.seal}
                    d="M8.5 1.7 10.5 2.8 12.9 2.7 13.9 4.8 15.6 6.4 15.1 8.6 15.6 10.8 13.9 12.3 12.9 14.4 10.5 14.3 8.5 15.3 6.5 14.3 4.1 14.4 3.1 12.3 1.4 10.8 1.9 8.6 1.4 6.4 3.1 4.8 4.1 2.7 6.5 2.8Z"
                    fill="currentColor"
                    stroke="currentColor"
                    strokeWidth="0.6"
                    strokeLinejoin="round"
                />
                <path
                    className={GLYPH_INK.white}
                    d="m5.3 8.7 2.2 2.1 4.1-4.2"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                />
            </>
        ),
    },
    "zalo/info": {
        width: 21,
        height: 21,
        stroke: 1.4,
        shapes: (
            <>
                <circle cx="10.5" cy="10.5" r="9.5" />
                <path d="M10.5 9.7v5.7" strokeWidth="1.9" />
                <circle cx="10.5" cy="6.5" r="1.4" fill="currentColor" stroke="none" />
            </>
        ),
    },
    "zalo/call": {
        width: 21,
        height: 21,
        stroke: 1.4,
        shapes: (
            <path d="M5.5 1.3C6.4 1.3 6.8 1.9 7.4 3L8.7 5.3C9.2 6.2 9 7 8.3 7.6L7.4 8.3C6.9 8.7 6.9 9.1 7.2 9.7 8.2 11.4 9.7 12.9 11.3 13.9 11.9 14.2 12.3 14.2 12.7 13.7L13.4 12.8C14 12.1 14.8 11.9 15.7 12.4L18.9 14.3C19.9 14.9 20.2 15.6 19.9 16.5 19 19 16.9 20.2 14.3 19.6 7.6 17.9 3.1 13.4 1.2 7.2 0.5 4.7 2 2.1 4.3 1.5 4.7 1.4 5.1 1.3 5.5 1.3Z" />
        ),
    },
    "zalo/menu": {
        width: 21,
        height: 16,
        stroke: 1.4,
        shapes: (
            <>
                <path d="M6.5 2h13.5M6.5 8h13.5M6.5 14h13.5" />
                <g fill="currentColor" stroke="none">
                    <circle cx="2" cy="2" r="1.6" />
                    <circle cx="2" cy="8" r="1.6" />
                    <circle cx="2" cy="14" r="1.6" />
                </g>
            </>
        ),
    },
    "zalo/follow": {
        width: 19,
        height: 16,
        stroke: 1.2,
        shapes: (
            <>
                <ellipse cx="7.3" cy="4.5" rx="3" ry="3.6" />
                <path d="M1.7 15.2c-0.7 0-1.1-0.5-0.9-1.2 0.5-2.7 3-4.5 6.5-4.5s6 1.8 6.5 4.5c0.2 0.7-0.2 1.2-0.9 1.2ZM12.5 5.9h5.6M15.3 3.1v5.6" />
            </>
        ),
    },
    "zalo/open": { width: 7, height: 13, stroke: 1.1, shapes: <path d="M0.8 0.8 6.2 6.5 0.8 12.2" /> },
    "zalo/heart": {
        width: 25,
        height: 25,
        shapes: (
            <>
                <circle className={GLYPH_INK.white} cx="12.5" cy="12.5" r="12.5" fill="currentColor" />
                <path
                    d="M12.5 18.7C9.1 16 6.3 13.7 6.3 10.7 6.3 8.7 7.8 7.3 9.6 7.3 10.9 7.3 12 8 12.5 9.2 13 8 14.1 7.3 15.4 7.3 17.2 7.3 18.7 8.7 18.7 10.7 18.7 13.7 15.9 16 12.5 18.7Z"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.1"
                />
            </>
        ),
    },
    "zalo/sticker": {
        width: 24,
        height: 24,
        stroke: 1.5,
        shapes: (
            <>
                <path d="M12 0.9C20.6 0.9 23.1 3.4 23.1 12S20.6 23.1 12 23.1 0.9 20.6 0.9 12 3.4 0.9 12 0.9Z" />
                <path d="M6.7 14.3c2.6 2.7 7.4 2.9 10.8 0.3M12.6 16.4c0.2 2.7 4.7 2.5 4.4-1.5" strokeWidth="1.3" />
                <g fill="currentColor" stroke="none">
                    <ellipse cx="7.3" cy="9.2" rx="1.3" ry="1.9" />
                    <ellipse cx="16.7" cy="9.2" rx="1.3" ry="1.9" />
                </g>
            </>
        ),
    },
    "zalo/more": {
        width: 27,
        height: 8,
        stroke: 1.5,
        shapes: (
            <>
                <circle cx="4" cy="4" r="2.75" />
                <circle cx="13.5" cy="4" r="2.75" />
                <circle cx="23" cy="4" r="2.75" />
            </>
        ),
    },
    "zalo/record": {
        width: 15,
        height: 22,
        stroke: 1.4,
        shapes: (
            <>
                <rect x="3.4" y="0.8" width="8.2" height="14.6" rx="4.1" />
                <path d="M0.9 11.3c0 4 2.9 6.6 6.6 6.6s6.6-2.6 6.6-6.6M7.5 17.9v3.2M5.2 21.2h4.6" />
            </>
        ),
    },
    "zalo/picture": {
        width: 25,
        height: 23,
        shapes: (
            <>
                <defs>
                    <linearGradient id={PICTURE_PAINT_ID} x1="0" y1="0" x2="0" y2="1">
                        <stop className={GLYPH_INK.sun} offset="0" stopColor="currentColor" />
                        <stop className={GLYPH_INK.dusk} offset="1" stopColor="currentColor" />
                    </linearGradient>
                </defs>
                <rect x="0.3" y="0.3" width="24.4" height="22.4" rx="4.5" fill={`url(#${PICTURE_PAINT_ID})`} />
                <circle className={GLYPH_INK.white} cx="5.3" cy="5.4" r="2.2" fill="currentColor" />
                <path
                    className={GLYPH_INK.white}
                    d="M4.7 20.4C3.1 20.4 2.2 19 2.2 17 2.2 14.7 3.7 13 5.5 13 7 13 7.7 13.9 9 13.9 11.1 13.9 12.3 10.5 15.7 10.5 18.2 10.5 19 12.5 20 13.6 21 14.7 22.8 15 22.8 17.3 22.8 19.2 21.7 20.4 20.1 20.4Z"
                    fill="currentColor"
                />
            </>
        ),
    },
    "zalo/send": {
        width: 25,
        height: 23,
        shapes: (
            <path
                className={GLYPH_INK.sent}
                d="M1.5 1.3 24 11.5 1.5 21.7 5 12.8 15.5 11.5 5 10.2Z"
                fill="currentColor"
            />
        ),
    },
}
