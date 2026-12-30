import { Fragment } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"
import { GlyphSvg } from "@/components/leaves/GlyphSvg"
import { BookingGlyphs } from "@/components/leaves/BookingGlyphs"
import { BOOKING_UI } from "./classNames"

/** The input row of a conversation: what stands beside the field, and what happens with the words. */
interface BookingComposerProps {
    readonly placeholder: string
    readonly send: string
    readonly isPending: boolean
    readonly before?: ReactNode
    readonly after?: ReactNode
    readonly onSend: (text: string) => void
}

/** A rounded field and a paper plane. */
export const BookingComposer = (props: BookingComposerProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <form
            className={BOOKING_UI.composer}
            onSubmit={(event) => {
                event.preventDefault()
                const form = event.currentTarget
                const value = new FormData(form).get("text")
                const text = typeof value === "string" ? value.trim() : ""
                if (text === "") return
                form.reset()
                props.onSend(text)
            }}
        >
            {props.before}
            <input
                className={BOOKING_UI.field}
                name="text"
                aria-label={props.placeholder}
                placeholder={props.placeholder}
                autoComplete="off"
                required
            />
            {props.after}
            <button type="submit" className={BOOKING_UI.plane} disabled={props.isPending}>
                <GlyphSvg drawing={BookingGlyphs["booking/send"]} label={props.send} />
            </button>
        </form>
    </Fragment>
)
