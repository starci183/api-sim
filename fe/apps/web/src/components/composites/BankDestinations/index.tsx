import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankLogo } from "@/components/leaves/BankLogo"
import { PhoneGlyph, type PhoneGlyphName } from "@/components/branches/PhoneGlyph"
import type { BankActions, BankView } from "@/modules/types"
import { BANK_DESTINATIONS } from "./classNames"

/** What the choice of a destination is drawn from. */
type BankDestinationsProps = { readonly view: BankView; readonly on: BankActions }

/** Where the money can go: what it says, what it promises, its glyph, and whether the simulator plays it. */
type Place = {
    readonly name: string
    readonly hint: string
    readonly glyph: PhoneGlyphName
    readonly isPlayed?: boolean
}

/** Where the money goes, chosen before the order: the three kinds of number, the reading by AI and who was paid before. */
export const BankDestinations = (props: BankDestinationsProps): ReactElement => {
    const { words } = props.view
    const places: ReadonlyArray<Place> = [
        { name: words.toCake, hint: words.toCakeHint, glyph: "bank/user" },
        { name: words.toOther, hint: words.toOtherHint, glyph: "bank/bank", isPlayed: true },
        { name: words.toCard, hint: words.toCardHint, glyph: "bank/card" },
    ]
    return (
        <Fragment reason="external: a bank app">
            <div className={BANK_DESTINATIONS.card}>
                {places.map((place) => (
                    <button
                        key={place.name}
                        type="button"
                        className={BANK_DESTINATIONS.row}
                        onClick={() => (place.isPlayed === true ? props.on.openForm() : props.on.act("more"))}
                    >
                        <span className={BANK_DESTINATIONS.face} aria-hidden="true">
                            <PhoneGlyph name={place.glyph} />
                        </span>
                        <span className={BANK_DESTINATIONS.words}>
                            <b>{place.name}</b>
                            <small>{place.hint}</small>
                        </span>
                        <PhoneGlyph name="bank/chevron" />
                    </button>
                ))}
            </div>
            <button type="button" className={BANK_DESTINATIONS.ai} onClick={() => props.on.act("more")}>
                <b>{words.byAi}</b>
                <small>{words.byAiHint}</small>
            </button>
            <b className={BANK_DESTINATIONS.heading}>{words.recentReceivers}</b>
            <div className={BANK_DESTINATIONS.rows}>
                {props.view.payees.map((payee) => (
                    <button
                        key={payee.id}
                        type="button"
                        className={BANK_DESTINATIONS.payee}
                        onClick={() => props.on.choose(payee.id)}
                    >
                        <BankLogo
                            logo={payee.logo}
                            statics={props.view.statics}
                            part="list"
                            height={20}
                            place={BANK_DESTINATIONS.mark}
                        />
                        <b>{payee.holder}</b>
                        <small>{`${payee.bank} · ${payee.number}`}</small>
                    </button>
                ))}
            </div>
        </Fragment>
    )
}
