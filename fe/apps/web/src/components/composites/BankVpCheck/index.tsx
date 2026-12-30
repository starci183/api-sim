import { Fragment } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"
import { BankLogo } from "@/components/leaves/BankLogo"
import { BankMoney } from "@/components/leaves/BankMoney"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import type { BankActions, BankView } from "@/modules/types"
import { VP_CHECK } from "./classNames"

/** What the check is drawn from. */
type BankVpCheckProps = { readonly view: BankView; readonly on: BankActions }

/** The two cards: the account the money leaves and the one it goes to. */
const Sides = (props: Pick<BankVpCheckProps, "view">): ReactElement => {
    const { view } = props
    const cards = [
        {
            key: "from",
            title: view.words.own.from,
            logo: view.theme.logo,
            name: view.person,
            account: view.ownNumber,
            end: view.balance,
        },
        {
            key: "to",
            title: view.words.own.to,
            logo: view.picked?.logo ?? null,
            name: view.picked?.short ?? view.payee?.bank,
            account: view.payee?.number,
            end: undefined,
        },
    ]
    return (
        <div className={VP_CHECK.sides}>
            {cards.map((card) => (
                <div key={card.key} className={VP_CHECK.side}>
                    <small>{card.title}</small>
                    <BankLogo logo={card.logo} statics={view.statics} part="list" height={22} place={VP_CHECK.logo} />
                    <b>{card.name}</b>
                    <span>{card.account}</span>
                    {card.end === undefined ? null : (
                        <>
                            <em>{card.end}</em>
                            <span className={VP_CHECK.down} aria-hidden="true">
                                <PhoneGlyph name="bank/down" />
                            </span>
                        </>
                    )}
                </div>
            ))}
        </div>
    )
}

/** VPBank's confirmation: the two sides, then each value under its name, and one green button. */
export const BankVpCheck = (props: BankVpCheckProps): ReactElement => {
    const { view, on } = props
    const rows: ReadonlyArray<readonly [string | undefined, ReactNode]> = [
        [view.words.holder, view.payee?.holder],
        [view.words.own.target, view.payee?.number],
        [
            view.words.amount,
            <div key="sum" className={VP_CHECK.sum}>
                <BankMoney money={view.money} words={view.words.simulated} />
                <small>{view.spelled}</small>
            </div>,
        ],
        [view.words.own.fee, view.words.own.feeValue],
        [view.words.content, view.content],
        [view.words.method, view.words.methodValue],
        [view.words.dateTx, view.today.slice(-10)],
    ]
    return (
        <Fragment reason="external: a bank app">
            <div className={VP_CHECK.page}>
                <Sides view={view} />
                <dl className={VP_CHECK.list}>
                    {rows.map(([name, value]) => (
                        <div key={name}>
                            <dt>{name}</dt>
                            <dd>{value}</dd>
                        </div>
                    ))}
                </dl>
            </div>
            <button type="button" className={VP_CHECK.confirm} disabled={view.isPending} onClick={on.send}>
                {view.words.confirm}
            </button>
        </Fragment>
    )
}
