import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PhoneFace } from "@/components/leaves/PhoneFace"
import type { PhoneComment } from "@/modules/types"
import { FACEBOOK_COMMENT } from "./classNames"

/** The words round a comment. */
interface FacebookCommentWords {
    readonly author: string
    readonly reply: string
    readonly hide: string
    readonly unhide: string
    readonly hidden: string
}

/** A comment, the picture of the Page that may have written it, and what the reader can do with it. */
type FacebookCommentProps = {
    readonly comment: PhoneComment
    readonly logo: string | null
    readonly words: FacebookCommentWords
    readonly onAnswer: (id: string) => void
    readonly onHide: (id: string, isHidden: boolean) => void
}

/** One comment under a post, with an answer to one a step further in. */
export const FacebookComment = (props: FacebookCommentProps): ReactElement => {
    const { comment, logo, words, onAnswer, onHide } = props
    return (
        <Fragment reason="external: Facebook">
            <div
                className={FACEBOOK_COMMENT.root}
                data-depth={comment.isReply ? "reply" : "top"}
                data-hidden={comment.isHidden}
                data-enter={comment.isNew}
            >
                <PhoneFace
                    initials={comment.initial}
                    picture={comment.isPage ? logo : null}
                    size={comment.isReply ? 24 : 32}
                />
                <div>
                    <div className={FACEBOOK_COMMENT.balloon}>
                        <div className={FACEBOOK_COMMENT.signer}>
                            {comment.author}
                            {comment.isPage ? <span className={FACEBOOK_COMMENT.badge}>{words.author}</span> : null}
                        </div>
                        {comment.text}
                    </div>
                    <div className={FACEBOOK_COMMENT.meta}>
                        <span>{comment.when}</span>
                        {comment.isHidden ? <span>{words.hidden}</span> : null}
                        {comment.canAnswer ? (
                            <button type="button" onClick={() => onAnswer(comment.id)}>
                                {words.reply}
                            </button>
                        ) : null}
                        {comment.canHide ? (
                            <button type="button" onClick={() => onHide(comment.id, !comment.isHidden)}>
                                {comment.isHidden ? words.unhide : words.hide}
                            </button>
                        ) : null}
                    </div>
                </div>
            </div>
        </Fragment>
    )
}
