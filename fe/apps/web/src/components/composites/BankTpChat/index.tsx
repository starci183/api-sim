import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import { BankField } from "@/components/leaves/BankField"
import { BankLogo } from "@/components/leaves/BankLogo"
import { BankMoney } from "@/components/leaves/BankMoney"
import { BankPicked } from "@/components/leaves/BankPicked"
import type { BankActions, BankView } from "@/modules/types"
import { TP_CHAT } from "./classNames"

/** What the chat is drawn from. */
type BankTpChatProps = { readonly view: BankView; readonly on: BankActions }

/** The purple head: back, the mark of the receiver's bank and who they are. */
const Head = (props: BankTpChatProps): ReactElement => {
    const { view, on } = props
    const payee = view.payee
    return (
        <header className={TP_CHAT.head}>
            <button type="button" aria-label={view.words.back} onClick={on.back}>
                <PhoneGlyph name="bank/back" />
            </button>
            {payee === undefined ? (
                <b className={TP_CHAT.name}>{view.words.own.newTitle}</b>
            ) : (
                <>
                    <BankLogo logo={payee.logo} statics={view.statics} part="list" height={18} place={TP_CHAT.face} />
                    <span className={TP_CHAT.name}>
                        <b>{payee.holder}</b>
                        <small>{`${payee.holder} - ${payee.bank}`}</small>
                    </span>
                    <button type="button" aria-label={view.words.own.findSaved} onClick={() => on.act("more")}>
                        <PhoneGlyph name="bank/search" />
                    </button>
                </>
            )}
        </header>
    )
}

/** A receiver not yet named: the bank and the account number. */
const Fresh = (props: BankTpChatProps): ReactElement => {
    const { view, on } = props
    const mark = (
        <BankLogo
            logo={view.picked?.logo ?? null}
            statics={view.statics}
            part="list"
            height={22}
            place={TP_CHAT.logo}
        />
    )
    return (
        <div className={TP_CHAT.fresh}>
            <BankPicked
                row={TP_CHAT.bank}
                isAsking={view.picked === undefined}
                mark={mark}
                label={view.picked?.short ?? view.words.chooseBank}
                tail={<PhoneGlyph name="bank/chevron" />}
                onPress={() => on.openSheet("banks")}
            />
            <BankField
                row={TP_CHAT.field}
                label={view.words.number}
                value={view.typed}
                onWrite={on.writeNumber}
                isNumber
            />
            <small className={TP_CHAT.help}>{view.words.own.newHelp}</small>
        </div>
    )
}

/** What was sent this receiver, each as a bubble at the right, the oldest first. */
const Talk = (props: BankTpChatProps): ReactElement => {
    const { view, on } = props
    const sent = view.history.filter((line) => line.number === view.payee?.number && !line.isIn).toReversed()
    return (
        <div className={TP_CHAT.talk}>
            {sent.map((line) => (
                <Fragment key={line.code} reason="external: a bank app">
                    <time className={TP_CHAT.when}>{`${line.clock.slice(0, 5)}, ${line.date}`}</time>
                    <button type="button" className={TP_CHAT.out} onClick={() => on.openLine(line.code)}>
                        <BankMoney money={line.amount} words={view.words.simulated} />
                        <span>{line.content}</span>
                    </button>
                    <small className={TP_CHAT.sent}>{view.words.own.sentWord}</small>
                </Fragment>
            ))}
        </div>
    )
}

/** TPBank's chat with one receiver, or the two fields that name a new one. */
export const BankTpChat = (props: BankTpChatProps): ReactElement => {
    const { view, on } = props
    return (
        <Fragment reason="external: a bank app">
            <div className={TP_CHAT.page}>
                <Head view={view} on={on} />
                {view.payee === undefined ? <Fresh view={view} on={on} /> : <Talk view={view} on={on} />}
                {view.payee === undefined ? null : (
                    <div className={TP_CHAT.bar}>
                        {(["bank/history", "bank/grid"] as const).map((glyph) => (
                            <button
                                key={glyph}
                                type="button"
                                aria-label={view.words.acts.more}
                                onClick={() => on.act("more")}
                            >
                                <PhoneGlyph name={glyph} />
                            </button>
                        ))}
                        <button type="button" className={TP_CHAT.write} onClick={() => on.showPad(true)}>
                            {view.words.own.write}
                            <PhoneGlyph name="bank/send" />
                        </button>
                    </div>
                )}
            </div>
        </Fragment>
    )
}
