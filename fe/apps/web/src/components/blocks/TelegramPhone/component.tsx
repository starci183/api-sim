import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PhoneButton } from "@/components/composites/PhoneButton"
import { PhoneFileButton } from "@/components/composites/PhoneFileButton"
import { PhoneInput } from "@/components/composites/PhoneInput"
import { TelegramBubble } from "@/components/composites/TelegramBubble"
import { TelegramKeys } from "@/components/composites/TelegramKeys"
import { IosPhone } from "@/components/frames/IosPhone"
import { PhoneForm } from "@/components/frames/PhoneForm"
import { PhoneDayBadge } from "@/components/leaves/PhoneDayBadge"
import { PhoneFace } from "@/components/leaves/PhoneFace"
import { TelegramQuoteLine } from "@/components/leaves/TelegramQuoteLine"
import type {
    PhoneScreen,
    TelegramBoard,
    TelegramBubbleView,
    TelegramBubbleWords,
    TelegramKey,
    TelegramNotice,
    TelegramQuote,
} from "@/modules/types"
import { TELEGRAM_PHONE } from "./classNames"
import "./telegram-phone.fragment.css"

/** The fixed words of the chat. */
export interface TelegramWords extends TelegramBubbleWords {
    /** Under a message the simulator wrote in the place of an app. */
    readonly sample: string
    readonly back: string
    readonly thread: string
    readonly about: string
    /** What the button at the foot of a chat that is not open says. */
    readonly begin: string
    readonly attach: string
    readonly record: string
    readonly send: string
    readonly board: string
    readonly close: string
}

/** What the chat shows. */
export interface TelegramPhoneView {
    readonly words: TelegramWords
    readonly bot: string
    /** Two letters that stand for the picture of the bot. */
    readonly initials: string
    /** The address of the bot's picture, when it has one. */
    readonly picture?: string | undefined
    /** What stands under the name: what it is, or what it is doing. */
    readonly state: string
    readonly isDoing: boolean
    /** What the bot is for, in the middle of a chat that has not begun. */
    readonly about: string
    readonly isNew: boolean
    readonly isOpen: boolean
    /** Its buttons take a press and pictures can be sent; a sample has no app behind it. */
    readonly isPressable: boolean
    /** The messages in the order they were said, those one side wrote in a row together. */
    readonly groups: ReadonlyArray<ReadonlyArray<TelegramBubbleView>>
    readonly board: TelegramBoard | null
    readonly reply: TelegramQuote | null
    readonly notice: TelegramNotice | null
    /** What stands in the empty field, and what stands in it not sent yet. */
    readonly hint: string
    readonly draft: string
    readonly screen: PhoneScreen
}

/** What the chat reports. */
export interface TelegramPhoneActions {
    readonly begin: () => void
    readonly write: (draft: string) => void
    readonly submit: () => void
    /** Sends a text at once: a button of the board, or a command inside a message. */
    readonly say: (text: string) => void
    readonly press: (key: TelegramKey) => void
    readonly sendPicture: (picture: string) => void
    readonly closeNotice: () => void
}

/** Props for {@link TelegramPhoneBase}. */
export type TelegramPhoneBaseProps = { readonly props: TelegramPhoneView; readonly on: TelegramPhoneActions }

/** The name of the bot over what it is, or over what it is doing. */
const Title = ({ props }: Pick<TelegramPhoneBaseProps, "props">): ReactElement => (
    <div className={TELEGRAM_PHONE.title}>
        <div className={TELEGRAM_PHONE.name}>{props.bot}</div>
        <div className={TELEGRAM_PHONE.state} data-active={props.isDoing} aria-live="polite">
            {props.isDoing ? (
                <span className={TELEGRAM_PHONE.dots} aria-hidden="true">
                    <span className={TELEGRAM_PHONE.dot} />
                    <span className={TELEGRAM_PHONE.dot} />
                    <span className={TELEGRAM_PHONE.dot} />
                </span>
            ) : null}
            {props.state}
        </div>
    </div>
)

const Thread = ({ props, on }: TelegramPhoneBaseProps): ReactElement => (
    <div className={TELEGRAM_PHONE.thread} role="log" aria-label={props.words.thread} tabIndex={0}>
        <div className={TELEGRAM_PHONE.talk}>
            {props.isNew ? (
                <div className={TELEGRAM_PHONE.about}>
                    <p className={TELEGRAM_PHONE.aboutTitle}>{props.words.about}</p>
                    {props.about}
                </div>
            ) : null}
            {props.groups.map((group) => (
                <Fragment key={group[0]?.id} reason="external: Telegram">
                    <PhoneDayBadge day={group[0]?.day} />
                    <div className={TELEGRAM_PHONE.group} data-side={group[0]?.side}>
                        {group.map((message) => (
                            <div key={message.id} className={TELEGRAM_PHONE.message} data-enter={message.isNew}>
                                <TelegramBubble message={message} words={props.words} onCommand={on.say} />
                                {message.rows.length === 0 ? null : (
                                    <TelegramKeys
                                        label={props.words.keys}
                                        rows={message.rows}
                                        isPressable={props.isPressable}
                                        onPress={on.press}
                                    />
                                )}
                                {message.isSample ? (
                                    <span className={TELEGRAM_PHONE.sample}>{props.words.sample}</span>
                                ) : null}
                            </div>
                        ))}
                    </div>
                </Fragment>
            ))}
        </div>
    </div>
)

const Composer = ({ props, on }: TelegramPhoneBaseProps): ReactElement => (
    <PhoneForm onSubmit={on.submit}>
        <PhoneFileButton
            glyph="telegram/attach"
            label={props.words.attach}
            {...(props.isPressable ? { onPick: on.sendPicture } : {})}
        />
        <div className={TELEGRAM_PHONE.field}>
            {props.reply === null ? null : (
                <div className={TELEGRAM_PHONE.reply}>
                    <TelegramQuoteLine quote={props.reply} />
                </div>
            )}
            <PhoneInput label={props.hint} value={props.draft} onWrite={on.write} />
        </div>
        {props.draft.trim() === "" ? (
            <PhoneButton glyph="telegram/record" label={props.words.record} />
        ) : (
            <PhoneButton glyph="telegram/send" label={props.words.send} isSubmit />
        )}
    </PhoneForm>
)

type BoardProps = Pick<TelegramPhoneActions, "say"> & { readonly label: string; readonly board: TelegramBoard }

const Board = ({ label, board, say }: BoardProps): ReactElement => (
    <div className={TELEGRAM_PHONE.board} data-tall={board.isTall} role="group" aria-label={label}>
        {board.rows.map((row) => (
            <div key={row[0]?.id} className={TELEGRAM_PHONE.row}>
                {row.map(({ id, text }) => (
                    <button key={id} type="button" className={TELEGRAM_PHONE.plate} onClick={() => say(text)}>
                        {text}
                    </button>
                ))}
            </div>
        ))}
    </div>
)

type NoticeProps = Pick<TelegramPhoneActions, "closeNotice"> & {
    readonly notice: TelegramNotice
    readonly bot: string
    readonly close: string
}

const Notice = ({ notice, bot, close, closeNotice }: NoticeProps): ReactElement =>
    notice.isAlert ? (
        <div className={TELEGRAM_PHONE.shade}>
            <div className={TELEGRAM_PHONE.alert} role="alertdialog" aria-label={bot}>
                <p className={TELEGRAM_PHONE.alertName}>{bot}</p>
                <p className={TELEGRAM_PHONE.alertText}>{notice.text}</p>
                <button type="button" className={TELEGRAM_PHONE.alertClose} onClick={closeNotice}>
                    {close}
                </button>
            </div>
        </div>
    ) : (
        <output className={TELEGRAM_PHONE.toast} onAnimationEnd={closeNotice}>
            {notice.text}
        </output>
    )

const TelegramPhoneFace = ({ props, on }: TelegramPhoneBaseProps): ReactElement => (
    <Fragment reason="external: Telegram">
        <IosPhone screen={props.screen} tone="light" ink="dark">
            <div className={TELEGRAM_PHONE.root}>
                <header className={TELEGRAM_PHONE.header}>
                    <span className={TELEGRAM_PHONE.back}>
                        <PhoneButton glyph="telegram/back" label={props.words.back} />
                    </span>
                    <Title props={props} />
                    <span className={TELEGRAM_PHONE.face}>
                        <PhoneFace initials={props.initials} picture={props.picture} size={38} />
                    </span>
                </header>
                <Thread props={props} on={on} />
                <div className={TELEGRAM_PHONE.foot} data-keys={props.isOpen && props.board !== null}>
                    {props.isOpen ? (
                        <Composer props={props} on={on} />
                    ) : (
                        <button type="button" className={TELEGRAM_PHONE.start} onClick={on.begin}>
                            {props.words.begin}
                        </button>
                    )}
                </div>
                {props.isOpen && props.board !== null ? (
                    <Board label={props.words.board} board={props.board} say={on.say} />
                ) : null}
                {props.notice === null ? null : (
                    <Notice
                        key={props.notice.id}
                        notice={props.notice}
                        bot={props.bot}
                        close={props.words.close}
                        closeNotice={on.closeNotice}
                    />
                )}
            </div>
        </IosPhone>
    </Fragment>
)

/** Draws the private chat with a Telegram bot as the person who writes to it sees it, on the screen of an iPhone. */
export const TelegramPhoneBase = (props: TelegramPhoneBaseProps): ReactElement => <TelegramPhoneFace {...props} />
