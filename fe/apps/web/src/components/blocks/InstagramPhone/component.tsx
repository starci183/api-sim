import { Fragment, Stack } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PhoneChatName } from "@/components/composites/PhoneChatName"
import { PhoneChatReplies } from "@/components/composites/PhoneChatReplies"
import { PhoneChatGroups } from "@/components/composites/PhoneChatGroups"
import { PhoneChatTyping } from "@/components/composites/PhoneChatTyping"
import { PhoneChatThread } from "@/components/frames/PhoneChatThread"
import { PhoneDeliveryNote } from "@/components/composites/PhoneDeliveryNote"
import { PhoneButton } from "@/components/composites/PhoneButton"
import { PhoneFileButton } from "@/components/composites/PhoneFileButton"
import { PhoneInput } from "@/components/composites/PhoneInput"
import { IosPhone } from "@/components/frames/IosPhone"
import { PhoneForm } from "@/components/frames/PhoneForm"
import { PhoneFace } from "@/components/leaves/PhoneFace"
import { PhoneGlyph } from "@/components/leaves/PhoneGlyph"
import type { PhoneChatMessage, PhoneDeliveryNoteView, PhoneReply, PhoneScreen } from "@/modules/types"
import { INSTAGRAM_PHONE } from "./classNames"
import "./instagram-phone.fragment.css"

/** The fixed words of the chat. */
export interface InstagramWords {
    readonly back: string
    readonly call: string
    readonly video: string
    readonly profile: string
    readonly thread: string
    readonly camera: string
    readonly record: string
    readonly picture: string
    readonly emoji: string
    readonly placeholder: string
    readonly send: string
    readonly typing: string
    readonly seen: string
    readonly photo: string
    readonly replies: string
}

/** What the chat shows. */
export interface InstagramPhoneView {
    readonly words: InstagramWords
    readonly name: string
    readonly handle: string
    /** The handle and the name of the app. */
    readonly account: string
    /** The line under the handle: how many follow and how many posts there are. */
    readonly facts: string
    readonly initials: string
    readonly logo: string | null
    readonly isVerified: boolean
    readonly greeting: string
    readonly startedAt: string
    readonly groups: ReadonlyArray<ReadonlyArray<PhoneChatMessage>>
    readonly isTyping: boolean
    readonly isSeen: boolean
    readonly replies: ReadonlyArray<PhoneReply>
    readonly draft: string
    readonly screen: PhoneScreen
    readonly note: PhoneDeliveryNoteView
}

/** What the chat reports. */
export interface InstagramPhoneActions {
    readonly write: (draft: string) => void
    readonly submit: () => void
    readonly tap: (title: string, payload: string) => void
    readonly sendPicture: (picture: string) => void
    readonly retry: () => void
}

/** Props for {@link InstagramPhoneBase}. */
export type InstagramPhoneBaseProps = { readonly props: InstagramPhoneView; readonly on: InstagramPhoneActions }

type Shown = Pick<InstagramPhoneBaseProps, "props">

const Header = ({ props }: Shown): ReactElement => (
    <header className={INSTAGRAM_PHONE.header}>
        <button type="button" aria-label={props.words.back} disabled>
            <PhoneGlyph name="messenger/back" />
        </button>
        <PhoneFace initials={props.initials} picture={props.logo} size={32} />
        <div className={INSTAGRAM_PHONE.title}>
            <PhoneChatName app="instagram" name={props.name} isVerified={props.isVerified} />
            <div className={INSTAGRAM_PHONE.handle}>{props.handle}</div>
        </div>
        <PhoneButton glyph="meta/call" label={props.words.call} />
        <PhoneButton glyph="meta/video" label={props.words.video} />
    </header>
)

const Head = ({ props }: Shown): ReactElement => (
    <div className={INSTAGRAM_PHONE.head}>
        <PhoneChatName
            app="instagram"
            name={props.name}
            isVerified={props.isVerified}
            face={{ initials: props.initials, logo: props.logo, size: 96 }}
        />
        <div className={INSTAGRAM_PHONE.facts}>{props.account}</div>
        <div className={INSTAGRAM_PHONE.facts}>{props.facts}</div>
        {props.greeting === "" ? null : <div className={INSTAGRAM_PHONE.greeting}>{props.greeting}</div>}
        <button type="button" className={INSTAGRAM_PHONE.profile} disabled>
            {props.words.profile}
        </button>
    </div>
)

const Thread = ({ props }: Shown): ReactElement => (
    <PhoneChatThread app="instagram" label={props.words.thread}>
        <Head props={props} />
        <PhoneChatGroups app="instagram" talk={props} />
        {props.isSeen ? <div className={INSTAGRAM_PHONE.seen}>{props.words.seen}</div> : null}
        {props.isTyping ? (
            <PhoneChatTyping app="instagram" label={props.words.typing} initials={props.initials} logo={props.logo} />
        ) : null}
    </PhoneChatThread>
)

const Composer = ({ props, on }: InstagramPhoneBaseProps): ReactElement => (
    <PhoneForm onSubmit={on.submit}>
        <span className={INSTAGRAM_PHONE.box}>
            <button type="button" className={INSTAGRAM_PHONE.camera} aria-label={props.words.camera} disabled>
                <PhoneGlyph name="meta/camera" />
            </button>
            <PhoneInput label={props.words.placeholder} value={props.draft} onWrite={on.write} />
            {props.draft.trim() === "" ? (
                <Fragment reason="external: Instagram">
                    <PhoneButton glyph="meta/mic" label={props.words.record} />
                    <PhoneFileButton glyph="meta/picture" label={props.words.picture} onPick={on.sendPicture} />
                    <PhoneButton glyph="meta/sticker" label={props.words.emoji} />
                </Fragment>
            ) : (
                <button type="submit" className={INSTAGRAM_PHONE.send}>
                    {props.words.send}
                </button>
            )}
        </span>
    </PhoneForm>
)

const InstagramPhoneFace = (props: InstagramPhoneBaseProps): ReactElement => (
    <Fragment reason="external: Instagram">
        <IosPhone screen={props.props.screen} tone="light">
            <div className={INSTAGRAM_PHONE.root}>
                <Header props={props.props} />
                <Thread props={props.props} />
                <PhoneChatReplies
                    app="instagram"
                    label={props.props.words.replies}
                    replies={props.props.replies}
                    onTap={props.on.tap}
                />
                <Composer props={props.props} on={props.on} />
            </div>
        </IosPhone>
    </Fragment>
)

/** Draws an Instagram direct message chat as the person who writes sees it, and what did not arrive under the phone. */
export const InstagramPhoneBase = (props: InstagramPhoneBaseProps): ReactElement => (
    <Stack gap="row">
        <InstagramPhoneFace {...props} />
        <PhoneDeliveryNote note={props.props.note} onRetry={props.on.retry} />
    </Stack>
)
