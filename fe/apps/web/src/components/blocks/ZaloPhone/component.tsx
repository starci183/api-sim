import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PhoneButton } from "@/components/composites/PhoneButton"
import { PhoneForm } from "@/components/frames/PhoneForm"
import { PhoneInput } from "@/components/composites/PhoneInput"
import { IosPhone } from "@/components/frames/IosPhone"
import { PhoneFace } from "@/components/leaves/PhoneFace"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import type { PhoneScreen } from "@/modules/types"
import { ZALO_PHONE } from "./classNames"
import "./zalo-phone.fragment.css"

/** One message of the chat. */
export interface ZaloMessage {
    readonly id: string
    /** Who wrote it: the Official Account, or the person whose phone this is. */
    readonly side: "account" | "person"
    readonly text: string
    /** The time it was sent, written as the reader's language writes it. */
    readonly time: string
}

/** The card an Official Account greets a person with, and the one thing it offers. */
export interface ZaloWelcome {
    readonly title: string
    readonly text: string
    readonly act: string
}

/** The fixed words of the chat. */
export interface ZaloWords {
    readonly back: string
    readonly verified: string
    readonly accountKind: string
    readonly info: string
    readonly call: string
    readonly menu: string
    readonly follow: string
    readonly thread: string
    readonly react: string
    readonly sticker: string
    readonly placeholder: string
    readonly more: string
    readonly record: string
    readonly picture: string
    readonly send: string
}

/** What the chat shows. */
export interface ZaloPhoneView {
    readonly words: ZaloWords
    readonly account: string
    /** Two letters that stand for the picture of the account. */
    readonly initials: string
    /** The address of the account's picture, when it has one. */
    readonly picture?: string | null
    readonly isVerified: boolean
    readonly isFollowing: boolean
    readonly welcome?: ZaloWelcome
    /** The messages in the order they were said, those one side wrote in a row together. */
    readonly groups: ReadonlyArray<ReadonlyArray<ZaloMessage>>
    /** Given, the talk shows its beginning, and goes back there when this changes; left out, it stays at its end. */
    readonly topOf?: string | undefined
    /** What stands in the field, not sent yet. */
    readonly draft: string
    readonly screen: PhoneScreen
}

/** What the chat reports. */
export interface ZaloPhoneActions {
    readonly follow: () => void
    readonly write: (draft: string) => void
    /** The person takes the one thing the welcome card offers. */
    readonly take: (act: string) => void
    readonly submit: () => void
}

/** Props for {@link ZaloPhoneBase}. */
export type ZaloPhoneBaseProps = { readonly props: ZaloPhoneView; readonly on: ZaloPhoneActions }

const Header = ({ props }: Pick<ZaloPhoneBaseProps, "props">): ReactElement => (
    <header className={ZALO_PHONE.header}>
        <span className={ZALO_PHONE.back}>
            <PhoneButton glyph="zalo/back" label={props.words.back} />
        </span>
        <div className={ZALO_PHONE.title}>
            <div className={ZALO_PHONE.name}>
                {props.account}
                {props.isVerified ? <PhoneGlyph name="zalo/verified" label={props.words.verified} /> : null}
            </div>
            <div className={ZALO_PHONE.kind}>{props.words.accountKind}</div>
        </div>
        <PhoneButton glyph="zalo/info" label={props.words.info} />
        <PhoneButton glyph="zalo/call" label={props.words.call} />
        <PhoneButton glyph="zalo/menu" label={props.words.menu} />
    </header>
)

const Thread = ({ props, on }: ZaloPhoneBaseProps): ReactElement => {
    const lastAnswer = props.groups.findLast((group) => group[0]?.side === "account")?.at(-1)?.id
    const { welcome } = props
    return (
        <div
            key={props.topOf}
            className={ZALO_PHONE.thread}
            data-opens={props.topOf === undefined ? undefined : "top"}
            role="log"
            aria-label={props.words.thread}
            tabIndex={0}
        >
            <div className={ZALO_PHONE.talk}>
                {welcome === undefined ? null : (
                    <div className={ZALO_PHONE.welcome}>
                        <div className={ZALO_PHONE.welcomeWords}>
                            <p className={ZALO_PHONE.welcomeTitle}>{welcome.title}</p>
                            {welcome.text}
                        </div>
                        <button type="button" className={ZALO_PHONE.welcomeAct} onClick={() => on.take(welcome.act)}>
                            {welcome.act}
                            <PhoneGlyph name="zalo/open" />
                        </button>
                    </div>
                )}
                {props.groups.map((group) => (
                    <div key={group[0]?.id} className={ZALO_PHONE.group} data-side={group[0]?.side}>
                        {group[0]?.side === "account" ? (
                            <span className={ZALO_PHONE.avatar}>
                                <PhoneFace
                                    initials={props.initials}
                                    picture={props.picture ?? null}
                                    size={24}
                                    isRinged
                                />
                            </span>
                        ) : null}
                        {group.map((message, index) => (
                            <div key={message.id} className={ZALO_PHONE.bubble}>
                                <span className={ZALO_PHONE.words}>{message.text}</span>
                                {index === group.length - 1 ? (
                                    <span className={ZALO_PHONE.time}>{message.time}</span>
                                ) : null}
                                {message.id === lastAnswer ? (
                                    <button
                                        type="button"
                                        className={ZALO_PHONE.heart}
                                        aria-label={props.words.react}
                                        disabled
                                    >
                                        <PhoneGlyph name="zalo/heart" />
                                    </button>
                                ) : null}
                            </div>
                        ))}
                    </div>
                ))}
            </div>
        </div>
    )
}

const Composer = ({ props, on }: ZaloPhoneBaseProps): ReactElement => {
    const isEmpty = props.draft.trim() === ""
    return (
        <PhoneForm onSubmit={on.submit}>
            <PhoneButton glyph="zalo/sticker" label={props.words.sticker} />
            <PhoneInput label={props.words.placeholder} value={props.draft} onWrite={on.write} />
            {isEmpty ? (
                <>
                    <PhoneButton glyph="zalo/more" label={props.words.more} />
                    <PhoneButton glyph="zalo/record" label={props.words.record} />
                    <PhoneButton glyph="zalo/picture" label={props.words.picture} />
                </>
            ) : (
                <PhoneButton glyph="zalo/send" label={props.words.send} isSubmit />
            )}
        </PhoneForm>
    )
}

const ZaloPhoneFace = ({ props, on }: ZaloPhoneBaseProps): ReactElement => (
    <Fragment reason="external: Zalo">
        <IosPhone screen={props.screen} tone="light">
            <div className={ZALO_PHONE.root}>
                <Header props={props} />
                {props.isFollowing ? null : (
                    <button type="button" className={ZALO_PHONE.follow} onClick={on.follow}>
                        <PhoneGlyph name="zalo/follow" />
                        {props.words.follow}
                    </button>
                )}
                <Thread props={props} on={on} />
                <Composer props={props} on={on} />
            </div>
        </IosPhone>
    </Fragment>
)

/** Draws the chat with a Zalo Official Account as the person who writes to it sees it, on the screen of an iPhone. */
export const ZaloPhoneBase = (props: ZaloPhoneBaseProps): ReactElement => <ZaloPhoneFace {...props} />
