import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PhoneButton } from "@/components/composites/PhoneButton"
import { PhoneInput } from "@/components/composites/PhoneInput"
import { IosPhone } from "@/components/frames/IosPhone"
import { PhoneForm } from "@/components/frames/PhoneForm"
import { PhoneFace } from "@/components/leaves/PhoneFace"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import { PhonePicture } from "@/components/leaves/PhonePicture"
import type { PhoneComment, PhoneCountedPost, PhonePerson, PhonePost, PhoneScreen } from "@/modules/types"
import { FACEBOOK_PHONE } from "./classNames"
import "./facebook-phone.fragment.css"

/** The fixed words of the Page. */
export interface FacebookWords {
    readonly back: string
    readonly search: string
    readonly more: string
    readonly followers: string
    readonly message: string
    readonly follow: string
    readonly tabs: string
    readonly posts: string
    readonly about: string
    readonly photos: string
    readonly empty: string
    readonly like: string
    readonly comment: string
    readonly share: string
    readonly photo: string
    readonly cover: string
    readonly sheet: string
    readonly close: string
    readonly author: string
    readonly reply: string
    readonly cancel: string
    readonly write: string
    readonly send: string
}

/** What the Page shows. */
export interface FacebookPageView {
    readonly words: FacebookWords
    readonly name: string
    readonly initials: string
    readonly logo: string | null
    readonly cover: string | null
    readonly category: string
    readonly description: string
    /** How many follow, written short. */
    readonly followers: string
    readonly isVerified: boolean
    /** Nothing until the state of the shop is read. */
    readonly posts: ReadonlyArray<PhoneCountedPost> | undefined
    /** The post whose comments are open, or null. */
    readonly open: PhonePost | null
    /** The open comments stand at their end. */
    readonly isAtNewest: boolean
    /** The words over the field while a comment is being answered, or null. */
    readonly answering: string | null
    readonly me: PhonePerson
    readonly draft: string
    readonly screen: PhoneScreen
}

/** What the Page reports. */
export interface FacebookPageActions {
    /** Goes to the Messenger chat; left out when the shell around the phone has none. */
    readonly message?: () => void
    readonly like: (id: string) => void
    readonly openPost: (id: string | null) => void
    readonly answer: (id: string | null) => void
    readonly write: (draft: string) => void
    readonly submit: () => void
}

/** Props for {@link FacebookPagePhoneBase}. */
export type FacebookPagePhoneBaseProps = { readonly props: FacebookPageView; readonly on: FacebookPageActions }

type Shown = Pick<FacebookPagePhoneBaseProps, "props">

const Tick = ({ props }: Shown): ReactElement | null =>
    props.isVerified ? (
        <span className={FACEBOOK_PHONE.tick}>
            <PhoneGlyph name="meta/verified" />
        </span>
    ) : null

const Header = ({ props }: Shown): ReactElement => (
    <header className={FACEBOOK_PHONE.header}>
        <button type="button" aria-label={props.words.back} disabled>
            <PhoneGlyph name="messenger/back" />
        </button>
        <div className={FACEBOOK_PHONE.heading}>{props.name}</div>
        <PhoneButton glyph="meta/search" label={props.words.search} />
        <PhoneButton glyph="meta/more" label={props.words.more} />
    </header>
)

const About = ({ props, on }: FacebookPagePhoneBaseProps): ReactElement => (
    <div className={FACEBOOK_PHONE.about}>
        {props.cover === null ? (
            <div className={FACEBOOK_PHONE.cover} />
        ) : (
            <PhonePicture src={props.cover} width={390} height={148} label={props.words.cover} shape="cover" />
        )}
        <div className={FACEBOOK_PHONE.face}>
            <PhoneFace initials={props.initials} picture={props.logo} size={100} />
        </div>
        <div>
            <div className={FACEBOOK_PHONE.name}>
                {props.name}
                <Tick props={props} />
            </div>
            <div className={FACEBOOK_PHONE.count}>
                <strong>{props.followers}</strong> {props.words.followers} · {props.category}
            </div>
            {props.description === "" ? null : <div className={FACEBOOK_PHONE.text}>{props.description}</div>}
            <div className={FACEBOOK_PHONE.acts}>
                <button
                    type="button"
                    className={FACEBOOK_PHONE.act}
                    data-kind="message"
                    disabled={on.message === undefined}
                    onClick={on.message}
                >
                    <PhoneGlyph name="meta/message" />
                    {props.words.message}
                </button>
                <button type="button" className={FACEBOOK_PHONE.act} disabled>
                    {props.words.follow}
                </button>
            </div>
            <div className={FACEBOOK_PHONE.tabs} role="group" aria-label={props.words.tabs}>
                <span className={FACEBOOK_PHONE.tab} data-on="true">
                    {props.words.posts}
                </span>
                <span className={FACEBOOK_PHONE.tab}>{props.words.about}</span>
                <span className={FACEBOOK_PHONE.tab}>{props.words.photos}</span>
            </div>
        </div>
    </div>
)

interface PostProps extends FacebookPagePhoneBaseProps {
    readonly post: PhoneCountedPost
}

const Post = ({ props, on, post }: PostProps): ReactElement => (
    <article className={FACEBOOK_PHONE.post} data-enter={post.isNew}>
        <div className={FACEBOOK_PHONE.by}>
            <PhoneFace initials={props.initials} picture={props.logo} size={40} />
            <div className={FACEBOOK_PHONE.who}>
                <div className={FACEBOOK_PHONE.author}>
                    {props.name}
                    <Tick props={props} />
                </div>
                <div className={FACEBOOK_PHONE.time}>
                    {post.when} · <PhoneGlyph name="meta/globe" />
                </div>
            </div>
            <PhoneButton glyph="meta/more" label={props.words.more} />
        </div>
        {post.text === "" ? null : <div className={FACEBOOK_PHONE.words}>{post.text}</div>}
        {post.picture === null ? null : (
            <PhonePicture src={post.picture} width={390} height={292} label={props.words.photo} shape="post" />
        )}
        <div className={FACEBOOK_PHONE.counts}>
            <span className={FACEBOOK_PHONE.liked}>
                {post.likes === 0 ? null : <PhoneGlyph name="meta/badge" />}
                {post.liked}
            </span>
            <span>{post.counted}</span>
        </div>
        <div className={FACEBOOK_PHONE.bar}>
            <button
                type="button"
                className={FACEBOOK_PHONE.tool}
                aria-pressed={post.isLiked}
                onClick={() => on.like(post.id)}
            >
                <PhoneGlyph name={post.isLiked ? "meta/thumb-on" : "meta/thumb"} />
                {props.words.like}
            </button>
            <button type="button" className={FACEBOOK_PHONE.tool} onClick={() => on.openPost(post.id)}>
                <PhoneGlyph name="meta/comment" />
                {props.words.comment}
            </button>
            <button type="button" className={FACEBOOK_PHONE.tool} disabled>
                <PhoneGlyph name="meta/share" />
                {props.words.share}
            </button>
        </div>
    </article>
)

interface CommentProps extends FacebookPagePhoneBaseProps {
    readonly comment: PhoneComment
}

const Comment = ({ props, on, comment }: CommentProps): ReactElement => (
    <div className={FACEBOOK_PHONE.comment} data-depth={comment.isReply ? "reply" : "top"} data-enter={comment.isNew}>
        <PhoneFace
            initials={comment.initial}
            picture={comment.isPage ? props.logo : null}
            size={comment.isReply ? 24 : 32}
        />
        <div>
            <div className={FACEBOOK_PHONE.balloon}>
                <div className={FACEBOOK_PHONE.signer}>
                    {comment.author}
                    {comment.isPage ? <span className={FACEBOOK_PHONE.badge}>{props.words.author}</span> : null}
                </div>
                {comment.text}
            </div>
            <div className={FACEBOOK_PHONE.meta}>
                <span>{comment.when}</span>
                {comment.isReply ? null : (
                    <button type="button" onClick={() => on.answer(comment.id)}>
                        {props.words.reply}
                    </button>
                )}
            </div>
        </div>
    </div>
)

const Sheet = ({ props, on }: FacebookPagePhoneBaseProps): ReactElement | null =>
    props.open === null ? null : (
        <Fragment reason="external: Facebook">
            <div className={FACEBOOK_PHONE.scrim} />
            <div className={FACEBOOK_PHONE.sheet} role="group" aria-label={props.words.sheet}>
                <div className={FACEBOOK_PHONE.top}>
                    {props.words.sheet}
                    <PhoneButton glyph="meta/close" label={props.words.close} onPress={() => on.openPost(null)} />
                </div>
                <div className={FACEBOOK_PHONE.list} data-newest={props.isAtNewest} tabIndex={0}>
                    <div>
                        {props.open.comments.map((comment) => (
                            <Comment key={comment.id} props={props} on={on} comment={comment} />
                        ))}
                    </div>
                </div>
                {props.answering === null ? null : (
                    <div className={FACEBOOK_PHONE.target}>
                        <span>{props.answering}</span>
                        <button type="button" onClick={() => on.answer(null)}>
                            {props.words.cancel}
                        </button>
                    </div>
                )}
                <PhoneForm onSubmit={on.submit}>
                    <PhoneFace initials={props.me.initial} size={32} />
                    <span className={FACEBOOK_PHONE.box}>
                        <PhoneInput label={props.words.write} value={props.draft} onWrite={on.write} />
                        <PhoneButton glyph="meta/send" label={props.words.send} isSubmit />
                    </span>
                </PhoneForm>
            </div>
        </Fragment>
    )

/** Draws a Facebook Page as a customer sees it, on the screen of an iPhone. */
export const FacebookPagePhoneBase = (props: FacebookPagePhoneBaseProps): ReactElement => (
    <Fragment reason="external: Facebook">
        <IosPhone screen={props.props.screen} tone="light">
            <div className={FACEBOOK_PHONE.root}>
                <Header props={props.props} />
                <div className={FACEBOOK_PHONE.body} tabIndex={0}>
                    <About props={props.props} on={props.on} />
                    {props.props.posts?.length === 0 ? (
                        <div className={FACEBOOK_PHONE.none}>{props.props.words.empty}</div>
                    ) : (
                        props.props.posts?.map((post) => (
                            <Post key={post.id} props={props.props} on={props.on} post={post} />
                        ))
                    )}
                </div>
                <Sheet props={props.props} on={props.on} />
            </div>
        </IosPhone>
    </Fragment>
)
