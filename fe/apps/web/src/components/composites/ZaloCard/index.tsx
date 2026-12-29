import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PhoneFace } from "@/components/leaves/PhoneFace"
import { PhonePicture } from "@/components/leaves/PhonePicture"
import type { ZaloMessageWords, ZaloTalkMessage } from "@/modules/types"
import { ZALO_CARD } from "./classNames"

/** A card, whose it is, and what its button does. */
type ZaloCardProps = {
    readonly message: ZaloTalkMessage
    readonly words: ZaloMessageWords
    /** Two letters that stand for the picture of the account, and that picture when it has one. */
    readonly initials: string
    readonly picture?: string | undefined
    /** Opens the page the person's details are written on. */
    readonly onShare: (messageId: string) => void
}

/** How large the picture of the account stands on a template message. */
const FACE = 46

/** A template message: it reaches a phone number, so it is headed by who sent it. */
const Template = ({
    message,
    initials,
    picture,
}: Pick<ZaloCardProps, "message" | "initials" | "picture">): ReactElement => (
    <div className={ZALO_CARD.template} data-enter={message.isNew}>
        <PhoneFace initials={initials} picture={picture} size={FACE} />
        {message.text}
    </div>
)

/** The account asks for the person's details. Its look is derived from the picture message: no capture of it was found. */
const Request = ({ message, words, onShare }: Pick<ZaloCardProps, "message" | "words" | "onShare">): ReactElement => (
    <div className={ZALO_CARD.asking} data-enter={message.isNew}>
        <PhonePicture
            src={message.url ?? ""}
            width={message.width}
            height={message.height}
            label={words.picture}
            shape="zalo"
        />
        <div className={ZALO_CARD.request}>
            <span className={ZALO_CARD.title}>{message.title}</span>
            {message.text}
            <button
                type="button"
                className={ZALO_CARD.act}
                disabled={message.isAnswered}
                onClick={() => onShare(message.id)}
            >
                {message.isAnswered ? words.shared : words.share}
            </button>
        </div>
    </div>
)

/** A message of an Official Account that is a card of its own: a template message, or the card that asks for details. */
export const ZaloCard = (props: ZaloCardProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        {props.message.kind === "template" ? (
            <Template message={props.message} initials={props.initials} picture={props.picture} />
        ) : (
            <Request message={props.message} words={props.words} onShare={props.onShare} />
        )}
        <span className={ZALO_CARD.stamp}>{props.message.time}</span>
    </Fragment>
)
