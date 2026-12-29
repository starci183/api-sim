import type { GlyphDrawing } from "./drawing"
import { GLYPH_INK } from "./classNames"

/** The names of the glyphs below. */
export type MessengerGlyphName =
    | "messenger/back"
    | "messenger/unfollow"
    | "messenger/info"
    | "messenger/add"
    | "messenger/camera"
    | "messenger/picture"
    | "messenger/record"
    | "messenger/emoji"
    | "messenger/like"
    | "messenger/send"

/** The glyphs of the Messenger chat. */
export const MESSENGER_GLYPHS: Readonly<Record<MessengerGlyphName, GlyphDrawing>> = {
    "messenger/back": {
        width: 12,
        height: 21,
        shapes: (
            <path
                d="M10.3 1.7 1.9 10.3 10.3 18.9"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        ),
    },
    "messenger/unfollow": {
        width: 40,
        height: 40,
        shapes: (
            <>
                <circle className={GLYPH_INK.coal} cx="20" cy="20" r="20" />
                <g transform="translate(12 12)">
                    <path d="M4.4 0h7.2c0.9 0 1.4 0.5 1.7 1.1H2.7C3 0.5 3.5 0 4.4 0ZM2.6 2.2h10.8l0.6 1.3H2ZM3.2 4.5h9.6c2 0 3.2 1.2 3.2 3.2v5c0 2.1-1.2 3.3-3.3 3.3H3.3C1.2 16 0 14.8 0 12.7v-5c0-2 1.2-3.2 3.2-3.2Z" />
                    <path
                        className={GLYPH_INK.coal}
                        d="m5.4 7.4 5.2 5.4m0-5.4-5.2 5.4"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                    />
                </g>
            </>
        ),
    },
    "messenger/info": {
        width: 40,
        height: 40,
        shapes: (
            <>
                <circle className={GLYPH_INK.coal} cx="20" cy="20" r="20" />
                <g transform="translate(10 10)">
                    <circle cx="10" cy="10" r="10" />
                    <circle className={GLYPH_INK.coal} cx="10" cy="5.3" r="1.7" fill="currentColor" />
                    <path
                        className={GLYPH_INK.coal}
                        d="M10 9.6v5.2"
                        stroke="currentColor"
                        strokeWidth="2.9"
                        strokeLinecap="round"
                    />
                </g>
            </>
        ),
    },
    "messenger/add": {
        width: 22,
        height: 22,
        shapes: (
            <>
                <circle cx="11" cy="11" r="11" />
                <path
                    className={GLYPH_INK.black}
                    d="M11 5.7v10.6M5.7 11h10.6"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                />
            </>
        ),
    },
    "messenger/camera": {
        width: 24,
        height: 20,
        shapes: (
            <>
                <path d="M9.2 0h5.6c1.2 0 1.9 0.4 2.5 1.3l0.6 0.9c0.4 0.6 0.8 0.8 1.6 0.8h0.7C22.6 3 24 4.4 24 6.7v9.6c0 2.4-1.3 3.7-3.7 3.7H3.7C1.3 20 0 18.7 0 16.3V6.7C0 4.4 1.4 3 3.8 3h0.7C5.3 3 5.7 2.8 6.1 2.2L6.7 1.3C7.3 0.4 8 0 9.2 0Z" />
                <circle
                    className={GLYPH_INK.black}
                    cx="12"
                    cy="11"
                    r="5.1"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                />
            </>
        ),
    },
    "messenger/picture": {
        width: 22,
        height: 20,
        shapes: (
            <>
                <path
                    fillRule="evenodd"
                    d="M3.7 0h14.6C20.7 0 22 1.3 22 3.7v12.6c0 2.4-1.3 3.7-3.7 3.7H3.7C1.3 20 0 18.7 0 16.3V3.7C0 1.3 1.3 0 3.7 0ZM4 2.5C3 2.5 2.5 3 2.5 4v9.9L9.3 10.5c1.2-0.6 2.2-0.6 3.4 0l6.8 3.4V4c0-1-0.5-1.5-1.5-1.5Z"
                />
                <circle cx="6.5" cy="6.5" r="1.9" />
            </>
        ),
    },
    "messenger/record": {
        width: 17,
        height: 22,
        shapes: (
            <>
                <rect x="4.5" y="0" width="8" height="13.3" rx="4" />
                <path
                    d="M1.2 9.2c0 4.3 3 7.3 7.3 7.3s7.3-3 7.3-7.3M8.5 16.5v3.5M4 20.9h9"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                />
            </>
        ),
    },
    "messenger/emoji": {
        width: 22,
        height: 22,
        shapes: (
            <>
                <circle cx="11" cy="11" r="11" />
                <ellipse className={GLYPH_INK.slate} cx="7.2" cy="9" rx="1.5" ry="2" fill="currentColor" />
                <ellipse className={GLYPH_INK.slate} cx="14.8" cy="9" rx="1.5" ry="2" fill="currentColor" />
                <path
                    className={GLYPH_INK.slate}
                    d="M6.3 14.9c2.6 2.2 6.8 2.2 9.4 0"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                />
            </>
        ),
    },
    "messenger/like": {
        width: 22,
        height: 24,
        shapes: (
            <>
                <path d="M1.9 11.2h1.2c1 0 1.5 0.5 1.5 1.5v9c0 1-0.5 1.5-1.5 1.5H1.9C0.7 23.2 0 21 0 17.2s0.7-6 1.9-6Z" />
                <path d="M10.3 1.5C10.5 0.5 11.1 0 12 0c1.7 0 2.9 1.5 2.9 3.7 0 1.4-0.4 2.9-0.9 4.1-0.2 0.6 0 0.9 0.6 0.9h4.9c1.5 0 2.5 0.9 2.5 2.1 0 0.7-0.3 1.2-0.8 1.6 0.5 0.4 0.7 0.9 0.7 1.5 0 1-0.5 1.7-1.3 2 0.3 0.3 0.4 0.7 0.4 1.2 0 1-0.6 1.7-1.5 1.9 0.2 0.3 0.2 0.6 0.2 0.9 0 1.3-1 2-2.7 2h-4.7c-2.4 0-4-0.5-5-1.3-0.5-0.4-0.7-0.9-0.7-1.6v-5.7c0-1.1 0.3-1.9 0.9-2.8L9.3 7.2c0.5-0.8 0.7-1.5 0.8-2.5Z" />
            </>
        ),
    },
    "messenger/send": {
        width: 23,
        height: 21,
        shapes: (
            <path d="M1.2 0.2 22 9.5c0.9 0.4 0.9 1.6 0 2L1.2 20.8c-0.8 0.4-1.5-0.3-1.2-1.1L2.7 12l9.8-1.5L2.7 9 0 1.3C-0.3 0.5 0.4-0.2 1.2 0.2Z" />
        ),
    },
}
