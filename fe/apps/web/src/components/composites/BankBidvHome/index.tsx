import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankArt } from "@/components/leaves/BankArt"
import { BankLogo } from "@/components/leaves/BankLogo"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import type { BankActions, BankView } from "@/modules/types"
import { BIDV_HOME } from "./classNames"

/** What the home is drawn from. */
type BankBidvHomeProps = { readonly view: BankView; readonly on: BankActions }

/** The mark and the two round buttons over the picture. */
const Top = (props: BankBidvHomeProps): ReactElement => (
    <span className={BIDV_HOME.top}>
        <span className={BIDV_HOME.mark}>
            {props.view.theme.logo === null ? null : (
                <BankLogo logo={props.view.theme.logo} statics={props.view.statics} part="full" height={22} />
            )}
        </span>
        <button
            type="button"
            className={BIDV_HOME.round}
            aria-label={props.view.words.search}
            onClick={() => props.on.act("more")}
        >
            <PhoneGlyph name="bank/search" />
        </button>
        <button
            type="button"
            className={BIDV_HOME.round}
            aria-label={props.view.words.change}
            onClick={() => props.on.act("more")}
        >
            <PhoneGlyph name="bank/bell" />
        </button>
    </span>
)

/** BIDV's home: a picture under dark green, the greeting on a glass panel, two pills and a sideways row of cards. */
export const BankBidvHome = (props: BankBidvHomeProps): ReactElement => (
    <Fragment reason="external: a bank app">
        <img className={BIDV_HOME.picture} src={`${props.view.statics}/banks/bidv-head.svg`} alt="" />
        <Top view={props.view} on={props.on} />
        <div className={BIDV_HOME.panel}>
            <span>{props.view.words.greeting}</span>
            <b>{props.view.person}</b>
        </div>
        <button type="button" className={BIDV_HOME.account} onClick={() => props.on.act("history")}>
            <span className={BIDV_HOME.face} aria-hidden="true">
                <PhoneGlyph name="bank/user" />
            </span>
            <span>{props.view.ownNumber}</span>
            <PhoneGlyph name="bank/arrow" />
        </button>
        <div className={BIDV_HOME.pills}>
            <button type="button" className={BIDV_HOME.service} onClick={() => props.on.act("card")}>
                {props.view.words.own.cardService}
            </button>
            <button type="button" className={BIDV_HOME.send} onClick={props.on.openForm}>
                {props.view.words.transfer}
            </button>
        </div>
        <div className={BIDV_HOME.banners}>
            <p className={BIDV_HOME.banner}>
                <BankArt name="coins" place={BIDV_HOME.art} />
                {props.view.words.banner}
            </p>
            <button type="button" className={BIDV_HOME.banner} onClick={() => props.on.act("scan")}>
                <BankArt name="code" place={BIDV_HOME.art} />
                {props.view.words.scanHint}
            </button>
        </div>
        <span className={BIDV_HOME.dots} aria-hidden="true" />
    </Fragment>
)
