import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankLogo } from "@/components/leaves/BankLogo"
import { BankMoney } from "@/components/leaves/BankMoney"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import type { BankActions, BankView } from "@/modules/types"
import { BANK_REVIEW } from "./classNames"

/** What the check is drawn from. */
type BankReviewProps = { readonly view: BankView; readonly on: BankActions }

/** What one row says. */
type RowProps = { readonly name: string; readonly value: string; readonly detail?: string }

const Row = (props: RowProps): ReactElement => (
    <div className={BANK_REVIEW.row}>
        <dt>{props.name}</dt>
        <dd>
            {props.value}
            {props.detail === undefined ? null : <small>{props.detail}</small>}
        </dd>
    </div>
)

/** The order read once more, row under row, before it goes. */
export const BankReview = (props: BankReviewProps): ReactElement => (
    <Fragment reason="external: a bank app">
        <p className={BANK_REVIEW.info}>
            <PhoneGlyph name="bank/info" />
            {props.view.words.reviewInfo}
        </p>
        <dl className={BANK_REVIEW.lines}>
            <Row name={props.view.words.method} value={props.view.words.methodValue} />
            <Row name={props.view.words.sourceAccount} value={props.view.ownNumber} />
            <Row name={props.view.words.receiverAccount} value={props.view.payee?.number ?? ""} />
            <div className={BANK_REVIEW.row}>
                <dt>{props.view.words.holder}</dt>
                <dd className={BANK_REVIEW.holder}>{props.view.payee?.holder}</dd>
            </div>
            <div className={BANK_REVIEW.row}>
                <dt>{props.view.words.toBank}</dt>
                <dd>
                    {props.view.picked?.logo == null ? null : (
                        <BankLogo logo={props.view.picked.logo} statics={props.view.statics} part="list" height={24} />
                    )}
                    {props.view.picked?.short ?? props.view.payee?.bank}
                    <small>{props.view.picked?.full}</small>
                </dd>
            </div>
            <Row name={props.view.words.content} value={props.view.content} />
            <Row name={props.view.words.fee} value={props.view.words.free} />
            <div className={BANK_REVIEW.row}>
                <dt>{props.view.words.amount}</dt>
                <dd className={BANK_REVIEW.sum}>
                    <BankMoney money={props.view.money} words={props.view.words.simulated} />
                    <small className={BANK_REVIEW.words}>{`(${props.view.spelled})`}</small>
                </dd>
            </div>
        </dl>
        <div className={BANK_REVIEW.auth}>
            <span>{props.view.words.auth}</span>
            <span className={BANK_REVIEW.chip}>{props.view.words.authValue}</span>
        </div>
        <button type="button" className={BANK_REVIEW.go} disabled={props.view.isPending} onClick={props.on.send}>
            {props.view.words.confirm}
        </button>
        {props.view.isPending ? <output className={BANK_REVIEW.wait} aria-label={props.view.words.loading} /> : null}
    </Fragment>
)
