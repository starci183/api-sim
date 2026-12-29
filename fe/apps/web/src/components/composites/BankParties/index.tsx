import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankLogo } from "@/components/leaves/BankLogo"
import { BankMoney } from "@/components/leaves/BankMoney"
import { PhoneGlyph } from "@/components/leaves/PhoneGlyph"
import type { BankActions, BankView } from "@/modules/types"
import { BANK_PARTIES } from "./classNames"

/** What the check is drawn from. */
type BankPartiesProps = { readonly view: BankView; readonly on: BankActions }

/** The two ends of the transfer on one card, what goes between them, and the way to finish. */
export const BankParties = (props: BankPartiesProps): ReactElement => (
    <Fragment reason="external: a bank app">
        <div className={BANK_PARTIES.card}>
            {[
                {
                    logo: props.view.theme.logo,
                    name: props.view.person,
                    detail: props.view.ownNumber,
                },
                {
                    logo: props.view.picked?.logo ?? null,
                    name: props.view.payee?.holder ?? "",
                    detail: `${props.view.payee?.number ?? ""} · ${props.view.picked?.short ?? ""}`,
                },
            ].map((party, at) => (
                <div key={party.detail} className={BANK_PARTIES.party}>
                    {at === 1 ? (
                        <span className={BANK_PARTIES.joint} aria-hidden="true">
                            <PhoneGlyph name="bank/down" />
                        </span>
                    ) : null}
                    <span className={BANK_PARTIES.face} aria-hidden="true">
                        {party.logo === null ? (
                            <PhoneGlyph name="bank/bank" />
                        ) : (
                            <BankLogo logo={party.logo} statics={props.view.statics} part="mark" height={24} />
                        )}
                    </span>
                    <span>
                        <b>{party.name}</b>
                        <small>{party.detail}</small>
                    </span>
                </div>
            ))}
            <dl className={BANK_PARTIES.rows}>
                <div>
                    <dt>{props.view.words.amount}</dt>
                    <dd className={BANK_PARTIES.sum}>
                        <BankMoney money={props.view.money} words={props.view.words.simulated} />
                        <small className={BANK_PARTIES.inwords}>{props.view.spelled}</small>
                    </dd>
                </div>
                <div>
                    <dt>{props.view.words.content}</dt>
                    <dd>{props.view.content}</dd>
                </div>
                <div>
                    <dt>{props.view.words.fee}</dt>
                    <dd>{props.view.words.free}</dd>
                </div>
            </dl>
        </div>
        <button type="button" className={BANK_PARTIES.go} disabled={props.view.isPending} onClick={props.on.send}>
            {props.view.words.confirmAll}
        </button>
        <p className={BANK_PARTIES.note}>{props.view.words.checkCarefully}</p>
        {props.view.isPending ? (
            <output className={BANK_PARTIES.wait} aria-label={props.view.words.loading}>
                {props.view.theme.logo === null ? null : (
                    <BankLogo logo={props.view.theme.logo} statics={props.view.statics} part="mark" height={24} />
                )}
            </output>
        ) : null}
    </Fragment>
)
