import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { BankActions, BankView } from "@/modules/types"
import { BANK_FORM } from "./classNames"

/** What the order is drawn from. */
type BankFormProps = { readonly view: BankView; readonly on: BankActions }

/** The order: who is paid, how much, and the words that go with it. */
export const BankForm = (props: BankFormProps): ReactElement => (
    <Fragment reason="external: a bank app">
        {props.view.theme.home === "account" ? (
            <div className={BANK_FORM.field}>
                {props.view.words.account}
                <b>
                    {props.view.words.balance}: {props.view.balance}
                </b>
            </div>
        ) : null}
        <b>{props.view.words.receiver}</b>
        {props.view.payees.length < 2
            ? null
            : props.view.payees.map((payee) => (
                  <button
                      key={payee.id}
                      type="button"
                      className={BANK_FORM.payee}
                      aria-pressed={payee.id === props.view.payee?.id}
                      onClick={() => props.on.choose(payee.id)}
                  >
                      {payee.bank} · {payee.number}
                  </button>
              ))}
        <div className={BANK_FORM.field}>
            {props.view.words.toBank}
            <b>{props.view.payee?.bank}</b>
        </div>
        <div className={BANK_FORM.field}>
            {props.view.words.number}
            <b>{props.view.payee?.number}</b>
        </div>
        <div className={BANK_FORM.field} data-locked="true">
            {props.view.words.holder}
            <b>{props.view.payee?.holder}</b>
        </div>
        <label className={BANK_FORM.field}>
            {props.view.words.amount}
            <span>
                <input
                    inputMode="numeric"
                    autoComplete="off"
                    value={props.view.amount}
                    onChange={(event) => props.on.writeAmount(event.target.value)}
                />
                <small>{props.view.unit}</small>
            </span>
        </label>
        {props.view.isShort ? <output className={BANK_FORM.note}>{props.view.words.short}</output> : null}
        <label className={BANK_FORM.field}>
            {props.view.theme.words === "message"
                ? `${props.view.words.content} (${props.view.content.length}/70)`
                : props.view.words.content}
            <input
                autoComplete="off"
                maxLength={props.view.theme.words === "message" ? 70 : 200}
                value={props.view.content}
                onChange={(event) => props.on.writeContent(event.target.value)}
            />
        </label>
        <button type="button" className={BANK_FORM.main} disabled={!props.view.isReady} onClick={props.on.review}>
            {props.view.words.next}
        </button>
    </Fragment>
)
