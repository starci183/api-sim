import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import { TelegramQuoteLine } from "@/components/leaves/TelegramQuoteLine"
import type {
    TelegramAttachment,
    TelegramBubbleView,
    TelegramBubbleWords,
    TelegramPicture,
    TelegramPiece,
} from "@/modules/types"
import { TELEGRAM_BUBBLE, TELEGRAM_MARKS } from "./classNames"

/** The message, its words, and what a press on a command in it does. */
type TelegramBubbleProps = {
    readonly message: TelegramBubbleView
    readonly words: TelegramBubbleWords
    readonly onCommand: (command: string) => void
}

/** How wide a picture is drawn, and how low and how tall it may be. */
const PICTURE = { width: 296, low: 90, tall: 340 } as const

type PictureFaceProps = { readonly picture: TelegramPicture; readonly label: string }

const PictureFace = ({ picture, label }: PictureFaceProps): ReactElement => {
    const ratio = picture.height / Math.max(1, picture.width)
    const height = Math.round(Math.min(PICTURE.tall, Math.max(PICTURE.low, PICTURE.width * ratio)))
    return (
        <svg
            className={TELEGRAM_BUBBLE.photo}
            viewBox={`0 0 ${PICTURE.width} ${height}`}
            width={PICTURE.width}
            height={height}
            role="img"
            aria-label={label}
        >
            <image href={picture.url} width={PICTURE.width} height={height} preserveAspectRatio="xMidYMid slice" />
        </svg>
    )
}

type FileFaceProps = { readonly file: TelegramAttachment }

const FileFace = ({ file }: FileFaceProps): ReactElement => (
    <a className={TELEGRAM_BUBBLE.file} href={file.url} target="_blank" rel="noreferrer">
        <span className={TELEGRAM_BUBBLE.fileMark}>
            <PhoneGlyph name="telegram/file" />
        </span>
        <span className={TELEGRAM_BUBBLE.fileName}>{file.name}</span>
        <span className={TELEGRAM_BUBBLE.fileSize}>{file.size}</span>
    </a>
)

type PieceFaceProps = Pick<TelegramBubbleProps, "onCommand"> & { readonly piece: TelegramPiece }

const PieceFace = ({ piece, onCommand }: PieceFaceProps): ReactElement => {
    const look = piece.marks.map((mark) => TELEGRAM_MARKS[mark]).join(" ")
    if (piece.href !== null) {
        return (
            <a className={`${TELEGRAM_BUBBLE.link} ${look}`} href={piece.href} target="_blank" rel="noreferrer">
                {piece.text}
            </a>
        )
    }
    if (piece.isCommand) {
        return (
            <button type="button" className={`${TELEGRAM_BUBBLE.link} ${look}`} onClick={() => onCommand(piece.text)}>
                {piece.text}
            </button>
        )
    }
    return <span className={look}>{piece.text}</span>
}

type MetaProps = Pick<TelegramBubbleProps, "message" | "words">

const Meta = ({ message, words }: MetaProps): ReactElement => (
    <span className={TELEGRAM_BUBBLE.meta}>
        {message.isEdited ? `${words.edited} ` : ""}
        {message.time}
        {message.side === "person" ? (
            <PhoneGlyph
                name={message.isTaken ? "telegram/taken" : "telegram/kept"}
                label={message.isTaken ? words.taken : words.kept}
            />
        ) : null}
    </span>
)

/** One message of a chat with a bot: what it answers, its picture, file and text, and its time. */
export const TelegramBubble = (props: TelegramBubbleProps): ReactElement => {
    const { message, words } = props
    return (
        <Fragment reason="external: Telegram">
            <div className={TELEGRAM_BUBBLE.bubble} data-bare={message.picture !== null && message.pieces.length === 0}>
                {message.quote === null ? null : <TelegramQuoteLine quote={message.quote} />}
                {message.picture === null ? null : <PictureFace picture={message.picture} label={words.picture} />}
                {message.file === null ? null : <FileFace file={message.file} />}
                <span className={TELEGRAM_BUBBLE.words}>
                    {message.pieces.map((piece) => (
                        <PieceFace key={piece.at} piece={piece} onCommand={props.onCommand} />
                    ))}
                </span>
                <Meta message={message} words={words} />
            </div>
        </Fragment>
    )
}
