import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PhoneButton } from "@/components/composites/PhoneButton"
import { IosPhone } from "@/components/frames/IosPhone"
import { PhoneFace } from "@/components/leaves/PhoneFace"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import type { PhoneScreen } from "@/modules/types"
import { TIKTOK_PHONE } from "./classNames"
import "./tiktok-phone.fragment.css"

/** One number of the profile and what it counts. */
export interface TiktokCount {
    readonly label: string
    readonly value: string
}

/** One video in the grid. */
export interface TiktokCell {
    readonly id: string
    /** It was posted while the screen was open, so it moves in once. */
    readonly isNew: boolean
    readonly color: string
    /** The still of its cover. */
    readonly still: string
    readonly views: string
    /** What the button that opens it is called. */
    readonly label: string
}

/** The video that is being watched. */
export interface TiktokFilm {
    readonly color: string
    readonly still: string
    readonly title: string
    readonly views: string
    readonly likes: string
    readonly comments: string
    readonly shares: string
}

/** The fixed words of the app. */
export interface TiktokWords {
    readonly loading: string
    readonly follow: string
    readonly followed: string
    readonly empty: string
    readonly back: string
    readonly next: string
    readonly likes: string
    readonly comments: string
    readonly shares: string
}

/** Everything the screen shows. */
export interface TiktokPhoneView {
    readonly screen: PhoneScreen
    readonly isLoading: boolean
    readonly name: string
    readonly initials: string
    readonly logo: string | null
    readonly isFollowed: boolean
    readonly handle: string
    readonly bio: string
    readonly counts: ReadonlyArray<TiktokCount>
    readonly cells: ReadonlyArray<TiktokCell>
    readonly film: TiktokFilm | undefined
    readonly words: TiktokWords
}

/** What a person does on the app. */
export interface TiktokPhoneActions {
    readonly watch: (videoId: string) => void
    readonly next: () => void
    readonly close: () => void
    readonly follow: () => void
}

/** Props for {@link TikTokPhoneBase}. */
export type TikTokPhoneBaseProps = { readonly props: TiktokPhoneView; readonly on: TiktokPhoneActions }

const Profile = ({ props, on }: TikTokPhoneBaseProps): ReactElement => (
    <>
        <span className={TIKTOK_PHONE.face}>
            <PhoneFace initials={props.initials} size={96} picture={props.logo} />
        </span>
        <p className={TIKTOK_PHONE.handle}>{props.handle}</p>
        <ul className={TIKTOK_PHONE.counts}>
            {props.counts.map((count) => (
                <li key={count.label} className={TIKTOK_PHONE.count}>
                    <strong>{count.value}</strong>
                    <small>{count.label}</small>
                </li>
            ))}
        </ul>
        {/* the vendor has no call that follows, so the press stays on this screen */}
        <button type="button" className={TIKTOK_PHONE.follow} aria-pressed={props.isFollowed} onClick={on.follow}>
            {props.isFollowed ? props.words.followed : props.words.follow}
        </button>
        <p className={TIKTOK_PHONE.name}>{props.name}</p>
        <p className={TIKTOK_PHONE.bio}>{props.bio}</p>
        {props.cells.length === 0 ? <p className={TIKTOK_PHONE.none}>{props.words.empty}</p> : null}
        <ul className={TIKTOK_PHONE.grid}>
            {props.cells.map((cell) => (
                <li key={cell.id} data-enter={cell.isNew}>
                    <button
                        type="button"
                        className={TIKTOK_PHONE.cell}
                        data-cover={cell.color}
                        aria-label={cell.label}
                        onClick={() => on.watch(cell.id)}
                    >
                        <img src={cell.still} alt="" />
                        <span>{cell.views}</span>
                    </button>
                </li>
            ))}
        </ul>
    </>
)

/** The film and the words of the app round it. */
type FilmProps = TikTokPhoneBaseProps & { readonly film: TiktokFilm }

const Film = ({ props, on, film }: FilmProps): ReactElement => (
    <div className={TIKTOK_PHONE.film} data-cover={film.color}>
        <img src={film.still} alt="" />
        <div className={TIKTOK_PHONE.top}>
            <PhoneButton glyph="tiktok/back" label={props.words.back} onPress={on.close} />
        </div>
        <button type="button" className={TIKTOK_PHONE.play} aria-label={props.words.next} onClick={on.next}>
            <PhoneGlyph name="tiktok/play" />
        </button>
        <ul className={TIKTOK_PHONE.side}>
            <li className={TIKTOK_PHONE.stat}>
                <PhoneGlyph name="tiktok/heart" label={props.words.likes} />
                {film.likes}
            </li>
            <li className={TIKTOK_PHONE.stat}>
                <PhoneGlyph name="tiktok/comment" label={props.words.comments} />
                {film.comments}
            </li>
            <li className={TIKTOK_PHONE.stat}>
                <PhoneGlyph name="tiktok/share" label={props.words.shares} />
                {film.shares}
            </li>
        </ul>
        <p className={TIKTOK_PHONE.caption}>
            <strong>{props.handle}</strong>
            <span>{film.title}</span>
            <small>{film.views}</small>
        </p>
    </div>
)

const Screen = ({ props, on }: TikTokPhoneBaseProps): ReactElement => {
    if (props.isLoading) return <output className={TIKTOK_PHONE.none}>{props.words.loading}</output>
    if (props.film === undefined) return <Profile props={props} on={on} />
    return <Film props={props} on={on} film={props.film} />
}

const TikTokPhoneFace = ({ props, on }: TikTokPhoneBaseProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <IosPhone
            screen={props.screen}
            tone={props.film === undefined ? "light" : "dark"}
            ink={props.film === undefined ? "dark" : undefined}
        >
            <div className={TIKTOK_PHONE.root}>
                <Screen props={props} on={on} />
            </div>
        </IosPhone>
    </Fragment>
)

/** Draws the shop's page on the video app, or the video that was opened from it. */
export const TikTokPhoneBase = (props: TikTokPhoneBaseProps): ReactElement => <TikTokPhoneFace {...props} />
