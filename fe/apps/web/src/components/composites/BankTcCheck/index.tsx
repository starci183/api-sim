import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankLogo } from "@/components/leaves/BankLogo"
import { BankMoney } from "@/components/leaves/BankMoney"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import type { BankActions, BankView } from "@/modules/types"
import { TC_CHECK } from "./classNames"

/** What the check is drawn from. */
type BankTcCheckProps = { readonly view: BankView; readonly on: BankActions }

/** The two ends of the transfer: the account it leaves, then the receiver and their bank. */
const Ends = (props: Pick<BankTcCheckProps, "view">): ReactElement => {
    const { view } = props
    return (
        <>
            <div className={TC_CHECK.from}>
                <BankLogo logo={view.theme.logo} statics={view.statics} part="list" height={22} place={TC_CHECK.logo} />
                <b>{view.words.own.payAccount}</b>
                <span>{view.ownNumber}</span>
            </div>
            <small className={TC_CHECK.head}>{view.words.own.toWord}</small>
            <div className={TC_CHECK.to}>
                <BankLogo
                    logo={view.picked?.logo ?? null}
                    statics={view.statics}
                    part="list"
                    height={22}
                    place={TC_CHECK.logo}
                />
                <b>{view.payee?.holder}</b>
                <span>{view.payee?.number}</span>
                <span>{view.picked?.full ?? view.payee?.bank}</span>
            </div>
        </>
    )
}

/** Techcombank's confirmation: a sheet over the sentence with the sum at its head and a black button at its foot. */
export const BankTcCheck = (props: BankTcCheckProps): ReactElement => {
    const { view, on } = props
    return (
        <Fragment reason="external: a bank app">
            <div className={TC_CHECK.page}>
                <button type="button" className={TC_CHECK.close} aria-label={view.words.close} onClick={on.back}>
                    <PhoneGlyph name="bank/close" />
                </button>
                <span className={TC_CHECK.head}>{view.words.own.confirmHead}</span>
                <BankMoney money={view.money} words={view.words.simulated} />
                <Ends view={view} />
                <dl className={TC_CHECK.facts}>
                    <dt>{view.words.own.fee}</dt>
                    <dd>{view.words.own.feeValue}</dd>
                    <dt>{view.words.content}</dt>
                    <dd>{view.content}</dd>
                    <dt>{view.words.own.expected}</dt>
                    <dd>
                        {view.words.own.atOnceFull}
                        <span className={TC_CHECK.napas}>{view.words.own.napas}</span>
                    </dd>
                </dl>
                <button type="button" className={TC_CHECK.confirm} disabled={view.isPending} onClick={on.send}>
                    {view.isPending ? (
                        <output className={TC_CHECK.wait} aria-label={view.words.loading} />
                    ) : (
                        view.words.confirm
                    )}
                </button>
            </div>
        </Fragment>
    )
}
