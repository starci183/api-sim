import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import { PhoneFace } from "@/components/leaves/PhoneFace"
import { PhonePicture } from "@/components/leaves/PhonePicture"
import { ZaloFileMark } from "@/components/leaves/ZaloFileMark"
import { ZaloMap } from "@/components/leaves/ZaloMap"
import type { ZaloMessageWords, ZaloTalkButton, ZaloTalkMessage } from "@/modules/types"
import { ZALO_MESSAGE } from "./classNames"

/** One message and its place in the run it stands in. */
type ZaloMessageProps = {
    readonly message: ZaloTalkMessage
    readonly words: ZaloMessageWords
    /** The letters of the person, whose round picture stands on a place they send. */
    readonly personInitials: string
    /** The last one a side wrote in a row says when. */
    readonly isLast: boolean
    /** The newest answer of the account carries the heart. */
    readonly hasHeart: boolean
    /** Presses a button that asks the account something; left out where nothing can be sent. */
    readonly onPress?: ((buttonId: string) => void) | undefined
}

/** How large a sticker is, and the round picture on a place. */
const STICKER = 94
const PLACE_FACE = 48

/** The letters after the last dot of a file's name: "PDF". */
const endingOf = (fileName: string): string => fileName.split(".").at(-1)?.slice(0, 4).toUpperCase() ?? ""

/** What was written, on the ground of its side. */
type WordsProps = Pick<ZaloMessageProps, "message" | "isLast" | "hasHeart" | "words">

const Words = ({ message, isLast, hasHeart, words }: WordsProps): ReactElement => (
    <div className={ZALO_MESSAGE.bubble} data-enter={message.isNew}>
        <span className={ZALO_MESSAGE.words}>{message.text}</span>
        {isLast ? <span className={ZALO_MESSAGE.time}>{message.time}</span> : null}
        {hasHeart ? (
            <button type="button" className={ZALO_MESSAGE.heart} aria-label={words.react} disabled>
                <PhoneGlyph name="zalo/heart" />
            </button>
        ) : null}
    </div>
)

type BarProps = Pick<ZaloMessageProps, "onPress"> & { readonly button: ZaloTalkButton }

/** One button under a text. What only a real phone does, a call or a text message, takes no press. */
const Bar = ({ button, onPress }: BarProps): ReactElement =>
    button.href === null ? (
        <button
            type="button"
            className={ZALO_MESSAGE.bar}
            disabled={button.kind !== "ask" || onPress === undefined}
            onClick={() => onPress?.(button.id)}
        >
            {button.title}
        </button>
    ) : (
        <a className={ZALO_MESSAGE.bar} href={button.href} target="_blank" rel="noopener noreferrer">
            {button.title}
        </a>
    )

/** A text with its buttons, each as wide as the text. */
const Asked = ({ message, onPress }: Pick<ZaloMessageProps, "message" | "onPress">): ReactElement => (
    <div className={ZALO_MESSAGE.asked} data-enter={message.isNew}>
        <div className={ZALO_MESSAGE.bubble}>
            <span className={ZALO_MESSAGE.words}>{message.text}</span>
        </div>
        {message.buttons.map((button) => (
            <Bar key={button.id} button={button} onPress={onPress} />
        ))}
    </div>
)

/** A picture: the account's reaches from side to side with its words under it, a person's stands without a ground. */
const Picture = (props: WordsProps): ReactElement => {
    const { message, words } = props
    const box = { width: message.width, height: message.height }
    const picture = (
        <PhonePicture
            src={message.url ?? ""}
            {...box}
            label={words.picture}
            shape="zalo"
            isNew={message.isNew && !message.isWide}
        />
    )
    if (!message.isWide)
        return (
            <>
                {picture}
                {message.text === null ? null : <Words {...props} />}
            </>
        )
    return (
        <div className={ZALO_MESSAGE.wide} data-enter={message.isNew}>
            {picture}
            {message.text === null ? null : <div className={ZALO_MESSAGE.wideWords}>{message.text}</div>}
        </div>
    )
}

/** A file: its mark, its name and what kind it is, then what was written with it. */
const File = (props: WordsProps): ReactElement => {
    const { message } = props
    const fileName = message.fileName ?? ""
    const ending = endingOf(fileName)
    return (
        <>
            <div className={ZALO_MESSAGE.bubble} data-enter={message.isNew}>
                <a className={ZALO_MESSAGE.file} href={message.url ?? undefined} target="_blank" rel="noreferrer">
                    <ZaloFileMark ending={ending} />
                    <span className={ZALO_MESSAGE.fileName}>
                        {fileName}
                        <div className={ZALO_MESSAGE.muted}>{ending}</div>
                    </span>
                </a>
            </div>
            {message.text === null ? null : <Words {...props} />}
        </>
    )
}

const Place = ({
    message,
    words,
    personInitials,
}: Pick<ZaloMessageProps, "message" | "words" | "personInitials">): ReactElement => (
    <div className={ZALO_MESSAGE.place} data-enter={message.isNew}>
        <ZaloMap />
        <div className={ZALO_MESSAGE.placeFace}>
            <PhoneFace initials={personInitials} size={PLACE_FACE} />
        </div>
        <div className={ZALO_MESSAGE.placeWords}>{words.place}</div>
    </div>
)

const Sticker = ({ message, words }: Pick<ZaloMessageProps, "message" | "words">): ReactElement => (
    <PhonePicture
        src={message.url ?? ""}
        width={STICKER}
        height={STICKER}
        label={words.sticker}
        shape="zaloSticker"
        isNew={message.isNew}
    />
)

/** Only words on a ground hold the time themselves; under everything else it stands on a ground of its own. */
const isTimeInside = ({ kind, text, buttons, isWide }: ZaloTalkMessage): boolean =>
    kind === "text" ? buttons.length === 0 : text !== null && !isWide

/** One message of the chat with an Official Account, drawn by what it carries. */
export const ZaloMessage = (props: ZaloMessageProps): ReactElement => {
    const { message, words, isLast, hasHeart, personInitials, onPress } = props
    const written = { message, words, isLast, hasHeart }
    const isAsking = message.kind === "text" && message.buttons.length > 0
    return (
        <Fragment reason="external: the simulated vendor's app">
            {message.kind === "text" && !isAsking ? <Words {...written} /> : null}
            {isAsking ? <Asked message={message} onPress={onPress} /> : null}
            {message.kind === "image" ? <Picture {...written} /> : null}
            {message.kind === "file" ? <File {...written} /> : null}
            {message.kind === "location" ? (
                <Place message={message} words={words} personInitials={personInitials} />
            ) : null}
            {message.kind === "sticker" ? <Sticker message={message} words={words} /> : null}
            {isLast && !isTimeInside(message) ? <span className={ZALO_MESSAGE.stamp}>{message.time}</span> : null}
            {message.isSample ? <span className={ZALO_MESSAGE.sample}>{words.sample}</span> : null}
        </Fragment>
    )
}
