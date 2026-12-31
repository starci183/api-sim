import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PhoneChatName } from "@/components/composites/PhoneChatName"
import { PhoneChatReplies } from "@/components/composites/PhoneChatReplies"
import { PhoneChatGroups } from "@/components/composites/PhoneChatGroups"
import { PhoneChatTyping } from "@/components/composites/PhoneChatTyping"
import { PhoneChatThread } from "@/components/frames/PhoneChatThread"
import { PhoneButton } from "@/components/composites/PhoneButton"
import { PhoneFileButton } from "@/components/composites/PhoneFileButton"
import { PhoneForm } from "@/components/frames/PhoneForm"
import { PhoneInput } from "@/components/composites/PhoneInput"
import { IosPhone } from "@/components/frames/IosPhone"
import { PhoneFace } from "@/components/leaves/PhoneFace"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import type { PhoneChatMessage, PhoneReply, PhoneScreen } from "@/modules/types"
import { MESSENGER_PHONE } from "./classNames"
import "./messenger-phone.fragment.css"

/** The fixed words of the chat. */
export interface MessengerWords {
    /** Under a message the simulator wrote in the place of an app. */
    readonly sample: string
    readonly back: string
    readonly kind: string
    readonly privacy: string
    readonly unfollow: string
    readonly info: string
    readonly profile: string
    readonly thread: string
    readonly add: string
    readonly camera: string
    readonly picture: string
    readonly record: string
    readonly placeholder: string
    readonly emoji: string
    readonly like: string
    readonly send: string
    readonly typing: string
    readonly seen: string
    readonly photo: string
    readonly replies: string
}

/** What the chat shows. */
export interface MessengerPhoneView {
    readonly words: MessengerWords
    readonly page: string
    /** The letters that stand for the Page when it has no picture. */
    readonly initials: string
    readonly logo: string | null
    readonly isVerified: boolean
    /** What a person reads on opening the chat; empty when the shop said nothing. */
    readonly greeting: string
    readonly category: string
    /** How many other chats wait unread; left out when there is none. */
    readonly unread?: number
    /** When the talk began, written as the reader's language writes it. */
    readonly startedAt: string
    /** The messages in the order they were said, those one side wrote in a row together. */
    readonly groups: ReadonlyArray<ReadonlyArray<PhoneChatMessage>>
    /** What stands under the last message when the person wrote it, or null. */
    readonly sent: string | null
    readonly isTyping: boolean
    /** The Page has read what the person wrote. */
    readonly isSeen: boolean
    /** The buttons the Page offers under its last message. */
    readonly replies: ReadonlyArray<PhoneReply>
    /** Given, the talk shows its beginning, and goes back there when this changes; left out, it stays at its end. */
    readonly topOf?: string | undefined
    /** What stands in the field, not sent yet. */
    readonly draft: string
    readonly screen: PhoneScreen
}

/** What the chat reports. */
export interface MessengerPhoneActions {
    readonly write: (draft: string) => void
    readonly submit: () => void
    readonly tap: (title: string, payload: string) => void
    readonly sendPicture: (picture: string) => void
    readonly like: () => void
}

/** Props for {@link MessengerPhoneBase}. */
export type MessengerPhoneBaseProps = { readonly props: MessengerPhoneView; readonly on: MessengerPhoneActions }

type Shown = Pick<MessengerPhoneBaseProps, "props">

const Header = ({ props }: Shown): ReactElement => (
    <header className={MESSENGER_PHONE.header}>
        <button type="button" className={MESSENGER_PHONE.back} aria-label={props.words.back} disabled>
            <PhoneGlyph name="messenger/back" />
            {props.unread === undefined ? null : <span className={MESSENGER_PHONE.unread}>{props.unread}</span>}
        </button>
        <PhoneFace initials={props.initials} picture={props.logo} size={36} />
        <div className={MESSENGER_PHONE.title}>
            <PhoneChatName app="messenger" name={props.page} isVerified={props.isVerified} />
            <div className={MESSENGER_PHONE.kind}>{props.words.kind}</div>
        </div>
    </header>
)

const Head = ({ props }: Shown): ReactElement => (
    <div className={MESSENGER_PHONE.head}>
        <PhoneChatName
            app="messenger"
            name={props.page}
            isVerified={props.isVerified}
            face={{ initials: props.initials, logo: props.logo, size: 100 }}
        />
        <div className={MESSENGER_PHONE.category}>{props.category}</div>
        {props.greeting === "" ? null : <div className={MESSENGER_PHONE.greeting}>{props.greeting}</div>}
        <button type="button" className={MESSENGER_PHONE.privacy} disabled>
            {props.words.privacy}
        </button>
        <div className={MESSENGER_PHONE.shortcuts}>
            <button type="button" className={MESSENGER_PHONE.shortcut} disabled>
                <PhoneGlyph name="messenger/unfollow" />
                {props.words.unfollow}
            </button>
            <button type="button" className={MESSENGER_PHONE.shortcut} disabled>
                <PhoneGlyph name="messenger/info" />
                {props.words.info}
            </button>
        </div>
        <button type="button" className={MESSENGER_PHONE.profile} disabled>
            {props.words.profile}
        </button>
    </div>
)

const Thread = ({ props }: Shown): ReactElement => (
    <PhoneChatThread
        key={props.topOf}
        app="messenger"
        label={props.words.thread}
        opensAtTop={props.topOf !== undefined}
    >
        <Head props={props} />
        <PhoneChatGroups app="messenger" talk={props} />
        {props.sent === null ? null : <div className={MESSENGER_PHONE.sent}>{props.sent}</div>}
        {props.isSeen ? (
            <div className={MESSENGER_PHONE.seen} role="img" aria-label={props.words.seen}>
                <PhoneFace initials={props.initials} picture={props.logo} size={14} />
            </div>
        ) : null}
        {props.isTyping ? (
            <PhoneChatTyping app="messenger" label={props.words.typing} initials={props.initials} logo={props.logo} />
        ) : null}
    </PhoneChatThread>
)

const Composer = ({ props, on }: MessengerPhoneBaseProps): ReactElement => {
    const isEmpty = props.draft.trim() === ""
    return (
        <PhoneForm onSubmit={on.submit}>
            <PhoneButton glyph="messenger/add" label={props.words.add} />
            <PhoneButton glyph="messenger/camera" label={props.words.camera} />
            <PhoneFileButton glyph="messenger/picture" label={props.words.picture} onPick={on.sendPicture} />
            <PhoneButton glyph="messenger/record" label={props.words.record} />
            <span className={MESSENGER_PHONE.box}>
                <PhoneInput label={props.words.placeholder} value={props.draft} onWrite={on.write} />
                <PhoneButton glyph="messenger/emoji" label={props.words.emoji} />
            </span>
            {isEmpty ? (
                <PhoneButton glyph="messenger/like" label={props.words.like} onPress={on.like} />
            ) : (
                <PhoneButton glyph="messenger/send" label={props.words.send} isSubmit />
            )}
        </PhoneForm>
    )
}

/** Draws the chat as the person who writes sees it, on the screen of an iPhone. */
const MessengerPhoneFace = ({ props, on }: MessengerPhoneBaseProps): ReactElement => (
    <Fragment reason="external: Messenger">
        <IosPhone screen={props.screen} tone="dark">
            <div className={MESSENGER_PHONE.root}>
                <Header props={props} />
                <Thread props={props} />
                <PhoneChatReplies app="messenger" label={props.words.replies} replies={props.replies} onTap={on.tap} />
                <Composer props={props} on={on} />
            </div>
        </IosPhone>
    </Fragment>
)

/** A Messenger chat with a Page, on the screen of an iPhone. */
export const MessengerPhoneBase = (props: MessengerPhoneBaseProps): ReactElement => <MessengerPhoneFace {...props} />
