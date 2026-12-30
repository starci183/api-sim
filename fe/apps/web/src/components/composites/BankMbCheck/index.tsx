import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankMoney } from "@/components/leaves/BankMoney"
import { BankLogo } from "@/components/leaves/BankLogo"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import type { BankActions, BankLogoData, BankView } from "@/modules/types"
import { MB_CHECK } from "./classNames"

/** What the check is drawn from. */
type BankMbCheckProps = { readonly view: BankView; readonly on: BankActions }

/** One side of the transfer: its title, the mark of the bank, the name, the account and the bank. */
type PartyProps = {
    readonly logo: BankLogoData | null
    readonly statics: string
    readonly title: string | undefined
    readonly name: string | undefined
    readonly account: string | undefined
    readonly bank: string | undefined
}

const Party = (props: PartyProps): ReactElement => (
    <div className={MB_CHECK.party}>
        <small>{props.title}</small>
        <span>
            <BankLogo logo={props.logo} statics={props.statics} part="list" height={18} place={MB_CHECK.logo} />
            <span>
                <b>{props.name}</b>
                <span>{props.account}</span>
                <small>{props.bank}</small>
            </span>
        </span>
    </div>
)

/** MB's confirmation: one white card from the amount to the words, the orange box and the two pills. */
export const BankMbCheck = (props: BankMbCheckProps): ReactElement => {
    const { view } = props
    return (
        <Fragment reason="external: a bank app">
            <div className={MB_CHECK.scroll}>
                <div className={MB_CHECK.card}>
                    <div className={MB_CHECK.sum}>
                        <small>{view.words.own.sumName}</small>
                        <BankMoney money={view.money} words={view.words.simulated} />
                        <small>{view.spelled}</small>
                    </div>
                    <Party
                        logo={view.theme.logo}
                        statics={view.statics}
                        title={view.words.own.sender}
                        name={view.person}
                        account={view.ownNumber}
                        bank={view.theme.name}
                    />
                    <Party
                        logo={view.picked?.logo ?? null}
                        statics={view.statics}
                        title={view.words.own.receiver}
                        name={view.payee?.holder}
                        account={view.payee?.number}
                        bank={view.picked?.full ?? view.payee?.bank}
                    />
                    <dl>
                        <div className={MB_CHECK.row}>
                            <dt>{view.words.content}</dt>
                            <dd>{view.content}</dd>
                        </div>
                        <div className={MB_CHECK.row}>
                            <dt>{view.words.method}</dt>
                            <dd>{view.words.methodValue}</dd>
                        </div>
                    </dl>
                </div>
                <p className={MB_CHECK.warn}>
                    <PhoneGlyph name="bank/warning" />
                    {view.words.reviewInfo}
                </p>
                <span className={MB_CHECK.foot}>
                    <button type="button" className={MB_CHECK.back} onClick={props.on.back}>
                        {view.words.own.goBack}
                    </button>
                    <button
                        type="button"
                        className={MB_CHECK.confirm}
                        disabled={view.isPending}
                        onClick={props.on.send}
                    >
                        {view.words.confirm}
                    </button>
                </span>
            </div>
        </Fragment>
    )
}
