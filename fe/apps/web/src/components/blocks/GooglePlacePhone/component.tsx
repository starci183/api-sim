import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PhoneButton } from "@/components/composites/PhoneButton"
import { IosPhone } from "@/components/frames/IosPhone"
import { PhoneFace } from "@/components/leaves/PhoneFace"
import { PhoneGlyph } from "@/components/leaves/PhoneGlyph"
import type { PhoneScreen } from "@/modules/types"
import { GOOGLE_PLACE } from "./classNames"
import "./google-place-phone.fragment.css"

/** How many stars a review can give. */
const STARS = [1, 2, 3, 4, 5] as const

/** One review on screen. */
export interface PlaceRow {
    readonly id: string
    readonly name: string
    readonly initial: string
    readonly stars: number
    readonly starsLabel: string
    readonly ago: string
    readonly comment: string
    readonly reply: string | null
    readonly replyAgo: string
    readonly isMine: boolean
    /** It came while the screen was open, so it moves in once. */
    readonly isNew: boolean
}

/** The fixed words of the place. */
export interface PlaceWords {
    readonly back: string
    readonly reviews: string
    readonly rate: string
    readonly write: string
    readonly owner: string
    readonly edit: string
    readonly remove: string
    readonly empty: string
    readonly comment: string
    readonly publish: string
    readonly deleteTitle: string
    readonly keep: string
    readonly loading: string
    readonly starOptions: ReadonlyArray<string>
}

/** What the place shows. */
export interface GooglePlaceView {
    readonly words: PlaceWords
    readonly screen: PhoneScreen
    readonly stage: "loading" | "place" | "write" | "delete"
    readonly name: string
    readonly kind: string
    readonly address: string
    readonly phone: string
    readonly description: string
    readonly logo: string | null
    readonly cover: string | null
    /** The mean of the stars written out; empty without a review. */
    readonly mean: string
    readonly meanStars: number
    readonly meanLabel: string
    readonly count: string
    readonly rows: ReadonlyArray<PlaceRow>
    readonly hasMine: boolean
    readonly isPlayed: boolean
    readonly stars: number
    readonly comment: string
    readonly isPending: boolean
}

/** What the place reports. */
export interface GooglePlaceActions {
    readonly write: (stars?: number) => void
    readonly rate: (stars: number) => void
    readonly type: (comment: string) => void
    readonly askToDelete: () => void
    readonly back: () => void
    readonly publish: () => void
    readonly remove: () => void
    readonly settle: (id: string) => void
}

/** Props for {@link GooglePlacePhoneBase}. */
export type GooglePlacePhoneBaseProps = { readonly props: GooglePlaceView; readonly on: GooglePlaceActions }

/** A row of stars with the words that say how many are lit. */
type StarsProps = { readonly value: number; readonly label: string }

const Stars = (props: StarsProps): ReactElement => (
    <span className={GOOGLE_PLACE.stars} role="img" aria-label={props.label}>
        {STARS.map((star) => (
            <span key={star} className={star <= props.value ? GOOGLE_PLACE.lit : undefined}>
                <PhoneGlyph name="google/star" />
            </span>
        ))}
    </span>
)

const Picker = ({ props, on }: GooglePlacePhoneBaseProps): ReactElement => (
    <div className={GOOGLE_PLACE.picker}>
        {STARS.map((star) => (
            <button
                key={star}
                type="button"
                className={star <= props.stars ? GOOGLE_PLACE.lit : undefined}
                aria-label={props.words.starOptions[star - 1]}
                aria-pressed={star === props.stars}
                disabled={!props.isPlayed}
                onClick={() => (props.stage === "write" ? on.rate(star) : on.write(star))}
            >
                <PhoneGlyph name="google/star" />
            </button>
        ))}
    </div>
)

/** One review of the list. */
type ReviewProps = GooglePlacePhoneBaseProps & { readonly row: PlaceRow }

const Review = ({ props, on, row }: ReviewProps): ReactElement => (
    <li
        className={row.isNew ? `${GOOGLE_PLACE.review} ${GOOGLE_PLACE.arrived}` : GOOGLE_PLACE.review}
        onAnimationEnd={() => on.settle(row.id)}
    >
        <div className={GOOGLE_PLACE.who}>
            <PhoneFace initials={row.initial} size={32} />
            <strong>{row.name}</strong>
        </div>
        <div>
            <Stars value={row.stars} label={row.starsLabel} /> <span className={GOOGLE_PLACE.muted}>{row.ago}</span>
        </div>
        {row.comment === "" ? null : <p>{row.comment}</p>}
        {row.reply === null ? null : (
            <div className={GOOGLE_PLACE.reply}>
                <strong>{props.words.owner}</strong>
                <span className={GOOGLE_PLACE.muted}>{row.replyAgo}</span>
                <p>{row.reply}</p>
            </div>
        )}
        {row.isMine ? (
            <div className={GOOGLE_PLACE.acts}>
                <button type="button" className={GOOGLE_PLACE.link} onClick={() => on.write()}>
                    {props.words.edit}
                </button>
                <button type="button" className={GOOGLE_PLACE.link} onClick={on.askToDelete}>
                    {props.words.remove}
                </button>
            </div>
        ) : null}
    </li>
)

const Place = ({ props, on }: GooglePlacePhoneBaseProps): ReactElement => (
    <div className={GOOGLE_PLACE.body}>
        <div className={GOOGLE_PLACE.cover}>
            {props.cover === null ? <PhoneGlyph name="google/store" /> : <img src={props.cover} alt="" />}
        </div>
        <div className={GOOGLE_PLACE.part}>
            {props.logo === null ? null : <img className={GOOGLE_PLACE.logo} src={props.logo} alt="" />}
            <h2 className={GOOGLE_PLACE.name}>{props.name}</h2>
            {props.mean === "" ? null : (
                <div className={GOOGLE_PLACE.score}>
                    {props.mean} <Stars value={props.meanStars} label={props.meanLabel} />
                    <span className={GOOGLE_PLACE.muted}>{props.count}</span>
                </div>
            )}
            {[props.kind, props.address, props.phone, props.description]
                .filter((line) => line !== "")
                .map((line) => (
                    <p key={line} className={GOOGLE_PLACE.muted}>
                        {line}
                    </p>
                ))}
            <h3 className={GOOGLE_PLACE.heading}>{props.words.reviews}</h3>
            {props.hasMine ? null : (
                <>
                    <span>{props.words.rate}</span>
                    <Picker props={props} on={on} />
                    <button
                        type="button"
                        className={GOOGLE_PLACE.main}
                        disabled={!props.isPlayed}
                        onClick={() => on.write()}
                    >
                        {props.words.write}
                    </button>
                </>
            )}
            {props.rows.length === 0 ? <p className={GOOGLE_PLACE.muted}>{props.words.empty}</p> : null}
            <ul className={GOOGLE_PLACE.list}>
                {props.rows.map((row) => (
                    <Review key={row.id} props={props} on={on} row={row} />
                ))}
            </ul>
        </div>
    </div>
)

const Header = ({ props, on }: GooglePlacePhoneBaseProps): ReactElement => (
    <header className={GOOGLE_PLACE.header}>
        <PhoneButton glyph="google/back" label={props.words.back} onPress={on.back} />
        <span>{props.name}</span>
    </header>
)

const Write = ({ props, on }: GooglePlacePhoneBaseProps): ReactElement => (
    <>
        <Header props={props} on={on} />
        <div className={GOOGLE_PLACE.part}>
            <Picker props={props} on={on} />
            <textarea
                className={GOOGLE_PLACE.field}
                aria-label={props.words.comment}
                placeholder={props.words.comment}
                maxLength={4000}
                value={props.comment}
                onChange={(event) => on.type(event.target.value)}
            />
            <button
                type="button"
                className={GOOGLE_PLACE.main}
                disabled={props.stars === 0 || props.isPending}
                onClick={on.publish}
            >
                {props.words.publish}
            </button>
        </div>
    </>
)

const Delete = ({ props, on }: GooglePlacePhoneBaseProps): ReactElement => (
    <>
        <Header props={props} on={on} />
        <div className={GOOGLE_PLACE.part}>
            <h3 className={GOOGLE_PLACE.heading}>{props.words.deleteTitle}</h3>
            <button type="button" className={GOOGLE_PLACE.main} disabled={props.isPending} onClick={on.remove}>
                {props.words.remove}
            </button>
            <button type="button" className={GOOGLE_PLACE.link} onClick={on.back}>
                {props.words.keep}
            </button>
        </div>
    </>
)

const Screen = ({ props, on }: GooglePlacePhoneBaseProps): ReactElement => {
    if (props.stage === "loading") return <output className={GOOGLE_PLACE.part}>{props.words.loading}</output>
    if (props.stage === "write") return <Write props={props} on={on} />
    if (props.stage === "delete") return <Delete props={props} on={on} />
    return <Place props={props} on={on} />
}

const GooglePlacePhoneFace = ({ props, on }: GooglePlacePhoneBaseProps): ReactElement => (
    <Fragment reason="external: Google Maps">
        <IosPhone screen={props.screen} tone="light" ink="dark">
            <div className={GOOGLE_PLACE.root}>
                <Screen props={props} on={on} />
            </div>
        </IosPhone>
    </Fragment>
)

/** Draws a place of the map app, with its reviews, as a customer sees it. */
export const GooglePlacePhoneBase = (props: GooglePlacePhoneBaseProps): ReactElement => (
    <GooglePlacePhoneFace {...props} />
)
