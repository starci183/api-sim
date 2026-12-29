import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import { PhonePicture } from "@/components/leaves/PhonePicture"
import { ZaloFileMark } from "@/components/leaves/ZaloFileMark"
import { ZaloMap } from "@/components/leaves/ZaloMap"
import type { ZaloMessageWords, ZaloTalkMessage } from "@/modules/types"
import { ZALO_MESSAGE } from "./classNames"

/** One message, the account it is with, and its place in the run it stands in. */
type ZaloMessageProps = {
    readonly message: ZaloTalkMessage
    readonly account: string
    readonly words: ZaloMessageWords
    /** The last one a side wrote in a row says when. */
    readonly isLast: boolean
    /** The newest answer of the account carries the heart. */
    readonly hasHeart: boolean
}

/** How large a picture and a sticker are in the chat. */
const PICTURE = { width: 250, height: 188 } as const
const STICKER = { width: 112, height: 112 } as const

/** The letters after the last dot of a file's name: "PDF". */
const endingOf = (fileName: string): string => fileName.split(".").at(-1)?.slice(0, 4).toUpperCase() ?? ""

/** The time, under the words of a bubble or bare under a picture. */
type TimeProps = Pick<ZaloMessageProps, "message" | "isLast"> & { readonly isBare?: boolean }

const Time = (props: TimeProps): ReactElement | null =>
    props.isLast ? (
        <span className={props.isBare === true ? ZALO_MESSAGE.stamp : ZALO_MESSAGE.time}>{props.message.time}</span>
    ) : null

/** A message and what every kind of it is drawn with. */
type PartProps = Omit<ZaloMessageProps, "account">

const Words = ({ message, isLast, hasHeart, words }: PartProps): ReactElement => (
    <div className={ZALO_MESSAGE.bubble} data-enter={message.isNew}>
        {message.fileName === null || message.url === null ? (
            <span className={ZALO_MESSAGE.words}>{message.text}</span>
        ) : (
            <a className={ZALO_MESSAGE.file} href={message.url} target="_blank" rel="noreferrer">
                <ZaloFileMark ending={endingOf(message.fileName)} />
                <span className={ZALO_MESSAGE.fileName}>{message.fileName}</span>
            </a>
        )}
        <Time message={message} isLast={isLast} />
        {hasHeart ? (
            <button type="button" className={ZALO_MESSAGE.heart} aria-label={words.react} disabled>
                <PhoneGlyph name="zalo/heart" />
            </button>
        ) : null}
    </div>
)

/** A picture or a sticker: it stands without a ground, and what was written with it under it. */
const Picture = (props: PartProps): ReactElement => {
    const { message, words, isLast } = props
    const isSticker = message.kind === "sticker"
    return (
        <>
            <PhonePicture
                src={message.url ?? ""}
                {...(isSticker ? STICKER : PICTURE)}
                label={isSticker ? words.sticker : words.picture}
                shape={isSticker ? "zaloSticker" : "zalo"}
                isNew={message.isNew}
            />
            {message.text === null ? <Time message={message} isLast={isLast} isBare /> : <Words {...props} />}
        </>
    )
}

const Place = ({ message, words, isLast }: PartProps): ReactElement => (
    <div className={ZALO_MESSAGE.place} data-enter={message.isNew}>
        <ZaloMap />
        <div className={ZALO_MESSAGE.placeWords}>
            {words.place}
            <div className={ZALO_MESSAGE.muted}>{message.place}</div>
            <Time message={message} isLast={isLast} />
        </div>
    </div>
)

type CardProps = Pick<ZaloMessageProps, "message" | "account" | "isLast">

/** A template message: it reaches a phone number, so it names who sent it. */
const Card = ({ message, account, isLast }: CardProps): ReactElement => (
    <div className={ZALO_MESSAGE.card} data-enter={message.isNew}>
        <div className={ZALO_MESSAGE.cardHead}>{account}</div>
        <div className={ZALO_MESSAGE.cardWords}>
            {message.text}
            <Time message={message} isLast={isLast} />
        </div>
    </div>
)

/** One message of the chat with an Official Account, drawn by what it carries. */
export const ZaloMessage = (props: ZaloMessageProps): ReactElement => {
    const { message, account, words, isLast, hasHeart } = props
    const shared = { message, words, isLast, hasHeart }
    return (
        <Fragment reason="external: the simulated vendor's app">
            {message.kind === "text" || message.kind === "file" ? <Words {...shared} /> : null}
            {message.kind === "image" || message.kind === "sticker" ? <Picture {...shared} /> : null}
            {message.kind === "location" ? <Place {...shared} /> : null}
            {message.kind === "template" ? <Card message={message} account={account} isLast={isLast} /> : null}
        </Fragment>
    )
}
