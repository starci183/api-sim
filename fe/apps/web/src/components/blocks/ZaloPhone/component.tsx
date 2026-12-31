import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PhoneButton } from "@/components/composites/PhoneButton"
import { PhoneFileButton } from "@/components/composites/PhoneFileButton"
import { PhoneForm } from "@/components/frames/PhoneForm"
import { PhoneInput } from "@/components/composites/PhoneInput"
import { ZaloCard } from "@/components/composites/ZaloCard"
import { ZaloDetailsForm } from "@/components/composites/ZaloDetailsForm"
import { ZaloMessage } from "@/components/composites/ZaloMessage"
import { ZaloTray } from "@/components/composites/ZaloTray"
import { IosPhone } from "@/components/frames/IosPhone"
import { PhoneDayBadge } from "@/components/leaves/PhoneDayBadge"
import { PhoneFace } from "@/components/leaves/PhoneFace"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import type {
    PhoneScreen,
    ZaloDetails,
    ZaloDetailsPage,
    ZaloMessageWords,
    ZaloTalkMessage,
    ZaloTrayView,
} from "@/modules/types"
import { ZALO_PHONE } from "./classNames"
import "./zalo-phone.fragment.css"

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
    readonly messageWords: ZaloMessageWords
    readonly account: string
    /** Two letters that stand for the picture of the account. */
    readonly initials: string
    /** The address of the account's picture, when it has one. */
    readonly picture?: string | undefined
    /** Two letters that stand for the person. */
    readonly personInitials: string
    readonly isVerified: boolean
    readonly isFollowing: boolean
    readonly welcome?: ZaloWelcome
    /** The messages in the order they were said, those one side wrote in a row together. */
    readonly groups: ReadonlyArray<ReadonlyArray<ZaloTalkMessage>>
    /** Given, the talk shows its beginning, and goes back there when this changes; left out, it stays at its end. */
    readonly topOf?: string | undefined
    /** Pictures, stickers, a place and a file can be sent; in the sample only a line can. */
    readonly canSendAll: boolean
    /** What stands open under the field; null while nothing does. */
    readonly tray: ZaloTrayView | null
    /** Stands over the chat; null while it is closed. */
    readonly details: ZaloDetailsPage | null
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
    /** Opens one of the two trays, or closes it. */
    readonly open: (kind: ZaloTrayView["kind"]) => void
    readonly pick: (id: string) => void
    readonly sendPicture: (picture: string) => void
    /** Presses a button under a message; left out in the sample. */
    readonly press?: (buttonId: string) => void
    /** Opens the page of the details for the card that asks for them. */
    readonly share: (messageId: string) => void
    readonly writeDetail: (name: keyof ZaloDetails, value: string) => void
    readonly submitDetails: () => void
    readonly closeDetails: () => void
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

/** What the account sends as a card of its own. */
const CARDS: ReadonlySet<ZaloTalkMessage["kind"]> = new Set(["template", "request"])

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
                    <Fragment key={group[0]?.id} reason="external: Zalo">
                        <PhoneDayBadge day={group[0]?.day} />
                        <div className={ZALO_PHONE.group} data-side={group[0]?.side}>
                            {group[0]?.side === "account" && !group[0].isWide ? (
                                <span className={ZALO_PHONE.avatar}>
                                    <PhoneFace
                                        initials={props.initials}
                                        picture={props.picture ?? null}
                                        size={24}
                                        isRinged
                                    />
                                </span>
                            ) : null}
                            {group.map((message, index) =>
                                CARDS.has(message.kind) ? (
                                    <ZaloCard
                                        key={message.id}
                                        message={message}
                                        words={props.messageWords}
                                        initials={props.initials}
                                        picture={props.picture}
                                        onShare={on.share}
                                    />
                                ) : (
                                    <ZaloMessage
                                        key={message.id}
                                        message={message}
                                        words={props.messageWords}
                                        personInitials={props.personInitials}
                                        isLast={index === group.length - 1}
                                        hasHeart={message.id === lastAnswer}
                                        onPress={on.press}
                                    />
                                ),
                            )}
                        </div>
                    </Fragment>
                ))}
            </div>
        </div>
    )
}

const Composer = ({ props, on }: ZaloPhoneBaseProps): ReactElement => {
    const isEmpty = props.draft.trim() === ""
    const picker = props.canSendAll ? { onPick: on.sendPicture } : {}
    const opener = (kind: ZaloTrayView["kind"]) =>
        props.canSendAll ? { onPress: () => on.open(kind), isOpen: props.tray?.kind === kind } : {}
    return (
        <PhoneForm onSubmit={on.submit}>
            <PhoneButton glyph="zalo/sticker" label={props.words.sticker} {...opener("stickers")} />
            <PhoneInput label={props.words.placeholder} value={props.draft} onWrite={on.write} />
            {isEmpty ? (
                <>
                    <PhoneButton glyph="zalo/more" label={props.words.more} {...opener("more")} />
                    <PhoneButton glyph="zalo/record" label={props.words.record} />
                    <PhoneFileButton glyph="zalo/picture" label={props.words.picture} {...picker} />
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
                {props.tray === null ? null : <ZaloTray tray={props.tray} onPick={on.pick} />}
                {props.details === null ? null : (
                    <ZaloDetailsForm
                        props={props.details}
                        on={{ close: on.closeDetails, write: on.writeDetail, submit: on.submitDetails }}
                    />
                )}
            </div>
        </IosPhone>
    </Fragment>
)

/** Draws the chat with a Zalo Official Account as the person who writes to it sees it, on the screen of an iPhone. */
export const ZaloPhoneBase = (props: ZaloPhoneBaseProps): ReactElement => <ZaloPhoneFace {...props} />
