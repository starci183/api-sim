import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankLogo } from "@/components/leaves/BankLogo"
import { BankTabs } from "@/components/leaves/BankTabs"
import { PhoneGlyph, type PhoneGlyphName } from "@/components/branches/PhoneGlyph"
import type { BankActions, BankStep, BankView } from "@/modules/types"
import { BANK_HEADER } from "./classNames"

/** What the head is drawn from, and the screen it stands over. */
type BankHeaderProps = { readonly view: BankView; readonly on: BankActions; readonly step: BankStep | "loading" }

/** What a part of the head is drawn from. */
type PartProps = { readonly view: BankView; readonly on: BankActions }

/** The bank's own logo where one is kept, else its name in words. */
const Brand = (props: Pick<PartProps, "view">): ReactElement => {
    const { logo, name } = props.view.theme
    return (
        <span className={BANK_HEADER.brand}>
            {logo === null ? null : (
                <BankLogo logo={logo} statics={props.view.statics} part={logo.isFull ? "full" : "mark"} height={24} />
            )}
            {logo?.isFull === true ? null : <b>{name}</b>}
        </span>
    )
}

/** The round buttons at the right of the head. */
const Bell = (props: PartProps): ReactElement => (
    <button
        type="button"
        className={BANK_HEADER.round}
        aria-label={props.view.words.change}
        onClick={() => props.on.act("more")}
    >
        <PhoneGlyph name="bank/bell" />
    </button>
)

/** What the round of glyphs over the picture offers. */
type PictureAct = "lookup" | "more" | "settings" | "card"

const PICTURE_ACTS: ReadonlyArray<PictureAct> = ["lookup", "more", "settings"]

const PICTURE_GLYPHS: Readonly<Record<PictureAct, PhoneGlyphName>> = {
    lookup: "bank/search",
    more: "bank/bell",
    settings: "bank/power",
    card: "bank/crown",
}

const CIRCLE_ACTS: ReadonlyArray<PictureAct> = ["card", "more", "settings"]

const Seek = (props: PartProps): ReactElement => (
    <>
        <button type="button" className={BANK_HEADER.seek} onClick={() => props.on.act("lookup")}>
            <PhoneGlyph name="bank/search" />
            {props.view.words.searchService}
        </button>
        <Bell view={props.view} on={props.on} />
        <button
            type="button"
            className={BANK_HEADER.round}
            aria-label={props.view.words.acts.more}
            onClick={() => props.on.act("more")}
        >
            <PhoneGlyph name="bank/chat" />
        </button>
    </>
)

/** The head that switches between the person's money and a business's, with the search, the bell and the person. */
const Switch = (props: PartProps): ReactElement => (
    <>
        <BankTabs
            names={[props.view.words.personalTab, props.view.words.businessTab]}
            at={0}
            look="head"
            onOther={() => props.on.act("more")}
        />
        <button
            type="button"
            className={BANK_HEADER.round}
            aria-label={props.view.words.search}
            onClick={() => props.on.act("lookup")}
        >
            <PhoneGlyph name="bank/search" />
        </button>
        <Bell view={props.view} on={props.on} />
        <span className={BANK_HEADER.face} aria-hidden="true">
            <PhoneGlyph name="bank/user" />
        </span>
    </>
)

/** The head of the home, the way each kind of bank has it. */
const Home = (props: PartProps): ReactElement => {
    const { head } = props.view.theme
    if (head === "greeting")
        return (
            <>
                <span className={BANK_HEADER.hello}>
                    <small>{props.view.words.greeting}</small>
                    <b>{props.view.person}</b>
                </span>
                <Bell view={props.view} on={props.on} />
            </>
        )
    if (head === "search") return <Seek view={props.view} on={props.on} />
    if (head === "switch") return <Switch view={props.view} on={props.on} />
    if (head === "profile")
        return (
            <>
                <span className={BANK_HEADER.face} aria-hidden="true">
                    <PhoneGlyph name="bank/user" />
                </span>
                <Brand view={props.view} />
                <Bell view={props.view} on={props.on} />
                <span className={BANK_HEADER.cards}>
                    {[props.view.words.cards, props.view.words.savings].map((name) => (
                        <button
                            key={name}
                            type="button"
                            className={BANK_HEADER.offer}
                            onClick={() => props.on.act("card")}
                        >
                            <b>{name}</b>
                            <small>{props.view.words.openCard}</small>
                        </button>
                    ))}
                </span>
            </>
        )
    return (
        <>
            {head === "picture" ? (
                <>
                    <img
                        className={BANK_HEADER.picture}
                        src={`${props.view.statics}/banks/vietcombank-head.svg`}
                        alt=""
                    />
                    <b className={BANK_HEADER.wordmark}>{props.view.words.wordmark}</b>
                    {PICTURE_ACTS.map((act) => (
                        <button
                            key={act}
                            type="button"
                            className={BANK_HEADER.plain}
                            aria-label={props.view.words.acts[act]}
                            onClick={() => props.on.act("more")}
                        >
                            <PhoneGlyph name={PICTURE_GLYPHS[act]} />
                        </button>
                    ))}
                </>
            ) : (
                <Brand view={props.view} />
            )}
            {head === "circles"
                ? CIRCLE_ACTS.map((act) => (
                      <button
                          key={act}
                          type="button"
                          className={BANK_HEADER.round}
                          aria-label={props.view.words.acts[act]}
                          onClick={() => props.on.act("more")}
                      >
                          <PhoneGlyph name={act === "settings" ? "bank/gear" : PICTURE_GLYPHS[act]} />
                      </button>
                  ))
                : null}
            {head === "picture" || head === "circles" ? null : <Bell view={props.view} on={props.on} />}
        </>
    )
}

/** The head of the bank app: the bank on the home, the screen's name and the way back elsewhere. */
export const BankHeader = (props: BankHeaderProps): ReactElement => (
    <Fragment reason="external: a bank app">
        <header className={BANK_HEADER.header}>
            {props.step === "home" || props.step === "loading" ? (
                <Home view={props.view} on={props.on} />
            ) : (
                <>
                    <button type="button" aria-label={props.view.words.back} onClick={props.on.back}>
                        <PhoneGlyph name="bank/back" />
                    </button>
                    <h2 className={BANK_HEADER.title}>{props.view.title}</h2>
                    {props.view.theme.head === "picture" ? (
                        <button type="button" aria-label={props.view.words.acts.places} onClick={props.on.finish}>
                            <PhoneGlyph name={props.step === "scan" ? "bank/flash" : "bank/home"} />
                        </button>
                    ) : null}
                </>
            )}
        </header>
    </Fragment>
)
