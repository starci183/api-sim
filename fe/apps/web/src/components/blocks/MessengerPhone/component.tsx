import { Fragment, Stack, Text } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PhoneButton } from "@/components/composites/PhoneButton"
import { PhoneForm } from "@/components/frames/PhoneForm"
import { PhoneInput } from "@/components/composites/PhoneInput"
import { IosPhone } from "@/components/frames/IosPhone"
import { PhoneFace } from "@/components/leaves/PhoneFace"
import { PhoneGlyph } from "@/components/leaves/PhoneGlyph"
import type { PhoneScreen } from "@/modules/types"
import { MESSENGER_PHONE } from "./classNames"
import "./messenger-phone.fragment.css"

/** One message of the chat. */
export interface MessengerMessage {
    readonly id: string
    /** Who wrote it: the Page, or the person whose phone this is. */
    readonly side: "page" | "person"
    readonly text: string
}

/** The fixed words of the chat. */
export interface MessengerWords {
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
}

/** What the chat shows. */
export interface MessengerPhoneView {
    /** The heading over the phone, when it stands beside settings. */
    readonly heading?: string | undefined
    readonly words: MessengerWords
    readonly page: string
    /** Two letters that stand for the picture of the Page. */
    readonly initials: string
    /** The address of the Page's picture, when it has one. */
    readonly picture?: string | undefined
    readonly category: string
    /** How many other chats wait unread; left out when there is none. */
    readonly unread?: number
    /** When the talk began, written as the reader's language writes it. */
    readonly startedAt: string
    /** The messages in the order they were said, those one side wrote in a row together. */
    readonly groups: ReadonlyArray<ReadonlyArray<MessengerMessage>>
    /** What stands under the last message when the person wrote it. */
    readonly sent: string
    /** What stands in the field, not sent yet. */
    readonly draft: string
    readonly screen: PhoneScreen
}

/** What the chat reports. */
export interface MessengerPhoneActions {
    readonly write: (draft: string) => void
    readonly submit: () => void
}

/** Props for {@link MessengerPhoneBase}. */
export type MessengerPhoneBaseProps = { readonly props: MessengerPhoneView; readonly on: MessengerPhoneActions }

const Header = ({ props }: Pick<MessengerPhoneBaseProps, "props">): ReactElement => (
    <header className={MESSENGER_PHONE.header}>
        <button type="button" className={MESSENGER_PHONE.back} aria-label={props.words.back} disabled>
            <PhoneGlyph name="messenger/back" />
            {props.unread === undefined ? null : <span className={MESSENGER_PHONE.unread}>{props.unread}</span>}
        </button>
        <PhoneFace initials={props.initials} picture={props.picture} size={36} />
        <div className={MESSENGER_PHONE.title}>
            <div className={MESSENGER_PHONE.name}>{props.page}</div>
            <div className={MESSENGER_PHONE.kind}>{props.words.kind}</div>
        </div>
    </header>
)

const Head = ({ props }: Pick<MessengerPhoneBaseProps, "props">): ReactElement => (
    <div className={MESSENGER_PHONE.head}>
        <PhoneFace initials={props.initials} picture={props.picture} size={100} />
        <div className={MESSENGER_PHONE.name}>{props.page}</div>
        <div className={MESSENGER_PHONE.category}>{props.category}</div>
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

const Thread = ({ props }: Pick<MessengerPhoneBaseProps, "props">): ReactElement => (
    <div className={MESSENGER_PHONE.thread} role="log" aria-label={props.words.thread} tabIndex={0}>
        <div className={MESSENGER_PHONE.talk}>
            <Head props={props} />
            <div className={MESSENGER_PHONE.when}>{props.startedAt}</div>
            {props.groups.map((group) => (
                <div key={group[0]?.id} className={MESSENGER_PHONE.group} data-side={group[0]?.side}>
                    {group[0]?.side === "page" ? (
                        <span className={MESSENGER_PHONE.avatar}>
                            <PhoneFace initials={props.initials} picture={props.picture} size={28} />
                        </span>
                    ) : null}
                    {group.map((message) => (
                        <div key={message.id} className={MESSENGER_PHONE.bubble}>
                            <span className={MESSENGER_PHONE.words}>{message.text}</span>
                        </div>
                    ))}
                </div>
            ))}
            {props.groups.at(-1)?.[0]?.side === "person" ? (
                <div className={MESSENGER_PHONE.sent}>{props.sent}</div>
            ) : null}
        </div>
    </div>
)

const Composer = ({ props, on }: MessengerPhoneBaseProps): ReactElement => {
    const isEmpty = props.draft.trim() === ""
    return (
        <PhoneForm onSubmit={on.submit}>
            <PhoneButton glyph="messenger/add" label={props.words.add} />
            <PhoneButton glyph="messenger/camera" label={props.words.camera} />
            <PhoneButton glyph="messenger/picture" label={props.words.picture} />
            <PhoneButton glyph="messenger/record" label={props.words.record} />
            <span className={MESSENGER_PHONE.box}>
                <PhoneInput label={props.words.placeholder} value={props.draft} onWrite={on.write} />
                <PhoneButton glyph="messenger/emoji" label={props.words.emoji} />
            </span>
            {isEmpty ? (
                <PhoneButton glyph="messenger/like" label={props.words.like} />
            ) : (
                <PhoneButton glyph="messenger/send" label={props.words.send} isSubmit />
            )}
        </PhoneForm>
    )
}

const MessengerPhoneFace = ({ props, on }: MessengerPhoneBaseProps): ReactElement => (
    <Fragment reason="external: Messenger">
        <IosPhone screen={props.screen} tone="dark">
            <div className={MESSENGER_PHONE.root}>
                <Header props={props} />
                <Thread props={props} />
                <Composer props={props} on={on} />
            </div>
        </IosPhone>
    </Fragment>
)

/** Draws a Messenger chat with a Page as the person who writes to it sees it, on the screen of an iPhone. */
export const MessengerPhoneBase = (props: MessengerPhoneBaseProps): ReactElement => {
    if (props.props.heading === undefined) return <MessengerPhoneFace {...props} />
    return (
        <Stack gap="row">
            <Text role="title.section">{props.props.heading}</Text>
            <MessengerPhoneFace {...props} />
        </Stack>
    )
}
