import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { KiotVietGlyph } from "@/components/leaves/KiotVietGlyph"
import { KV } from "./classNames"

/** What is typed, what the field asks for, the word that closes it, and what a change and the close do. */
type KiotVietSearchProps = {
    readonly value: string
    readonly hint: string
    readonly closeLabel: string
    readonly onChange: (value: string) => void
    readonly onClose: () => void
}

/** The search field that takes the place of a list's head. */
export const KiotVietSearch = (props: KiotVietSearchProps): ReactElement => (
    <Fragment reason="external: the simulated KiotViet app">
        <div className={KV.finder}>
            <label className={KV.field}>
                <KiotVietGlyph name="search" />
                <input
                    autoFocus
                    name="search"
                    value={props.value}
                    placeholder={props.hint}
                    aria-label={props.hint}
                    onChange={(event) => props.onChange(event.target.value)}
                />
            </label>
            <button type="button" className={KV.link} onClick={props.onClose}>
                {props.closeLabel}
            </button>
        </div>
    </Fragment>
)
