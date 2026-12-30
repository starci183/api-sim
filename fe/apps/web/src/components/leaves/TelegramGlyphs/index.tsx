import type { GlyphDrawing } from "@/modules/types"

/** The names of these glyphs. */
export type TelegramGlyphName =
    | "telegram/back"
    | "telegram/attach"
    | "telegram/record"
    | "telegram/send"
    | "telegram/file"
    | "telegram/open"
    | "telegram/copy"
    | "telegram/kept"
    | "telegram/taken"

/** The glyphs of the Telegram chat. */
export const TelegramGlyphs: Readonly<Record<TelegramGlyphName, GlyphDrawing>> = {
    "telegram/back": { width: 11, height: 18, stroke: 2.2, shapes: <path d="M9.6 1.5 1.8 9l7.8 7.5" /> },
    "telegram/attach": {
        width: 22,
        height: 24,
        stroke: 1.8,
        shapes: (
            <path d="M19.5 11.2 11.3 19.4a5 5 0 0 1-7.1-7.1L12.9 3.6a3.3 3.3 0 0 1 4.7 4.7L9 16.9a1.65 1.65 0 0 1-2.35-2.35l7.8-7.8" />
        ),
    },
    "telegram/record": {
        width: 18,
        height: 24,
        stroke: 1.8,
        shapes: (
            <>
                <rect x="5.5" y="1.5" width="7" height="13" rx="3.5" />
                <path d="M1.5 11a7.5 7.5 0 0 0 15 0M9 18.5v4" />
            </>
        ),
    },
    "telegram/send": { width: 18, height: 20, stroke: 2.4, shapes: <path d="M9 18.5V2M2 8.8 9 1.8l7 7" /> },
    "telegram/file": {
        width: 18,
        height: 22,
        stroke: 1.8,
        shapes: (
            <path d="M10.5 1.5H4A2.5 2.5 0 0 0 1.5 4v14A2.5 2.5 0 0 0 4 20.5h10a2.5 2.5 0 0 0 2.5-2.5V7.5ZM10.5 1.5v6h6" />
        ),
    },
    "telegram/open": { width: 9, height: 9, stroke: 1.5, shapes: <path d="m1.5 7.5 6-6M3 1.5h4.5V6" /> },
    "telegram/copy": {
        width: 10,
        height: 10,
        stroke: 1.3,
        shapes: (
            <>
                <rect x="3.2" y="3.2" width="6" height="6" rx="1.5" />
                <path d="M6.8 1H2.5A1.5 1.5 0 0 0 1 2.5v4.3" />
            </>
        ),
    },
    "telegram/kept": { width: 11, height: 9, stroke: 1.5, shapes: <path d="m1 5 2.8 2.8L9.6 1.3" /> },
    "telegram/taken": {
        width: 16,
        height: 9,
        stroke: 1.5,
        shapes: <path d="m1 5 2.8 2.8L9.6 1.3M7.4 7.3l.6.5 6.4-6.5" />,
    },
}
