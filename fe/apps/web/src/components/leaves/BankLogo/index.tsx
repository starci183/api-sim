import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { BankLogoData } from "@/modules/types"

/** The logo, where the pictures are served, which part of it, and how tall in points. */
type DrawnProps = {
    /** Nothing for a bank no picture of is kept: a plain house stands then. */
    readonly logo: BankLogoData | null
    readonly statics: string
    readonly part: "mark" | "full" | "list"
    readonly height: number
}

/** The same, with the class of the slot a list gives the mark, where the list has one. */
type BankLogoProps = DrawnProps & { readonly place?: string }

/** The same, once there is a logo to draw. */
type MarkProps = DrawnProps & { readonly logo: BankLogoData }

/** How wide the place of a mark in a list is, and how wide a mark may grow in it, both in heights of the list. */
const PLACE = 1.5

/** A logo that is kept, cut out of its file. */
const Mark = (props: MarkProps): ReactElement => {
    const view = props.part === "full" ? props.logo.whole : props.logo.mark
    const [, , width = 1, height = 1] = view.split(" ").map(Number)
    const image = (
        <image href={`${props.statics}/banks/${props.logo.file}`} width={props.logo.width} height={props.logo.height} />
    )
    // among other banks every mark gets the same area, so a wide word mark and a square one weigh alike
    const wide = Math.min(Math.sqrt(width / height), PLACE) * props.height
    const box = { width: PLACE * props.height, height: props.height }
    return (
        <Fragment reason="external: a bank app">
            {props.part === "list" ? (
                <svg {...box} viewBox={`0 0 ${box.width} ${box.height}`} aria-hidden="true" focusable="false">
                    <svg x={(box.width - wide) / 2} width={wide} height={props.height} viewBox={view}>
                        {image}
                    </svg>
                </svg>
            ) : (
                <svg
                    viewBox={view}
                    width={Math.round((props.height * width) / height)}
                    height={props.height}
                    aria-hidden="true"
                    focusable="false"
                >
                    {image}
                </svg>
            )}
        </Fragment>
    )
}

/** The mark, or a plain house for a bank none is kept of. */
const Drawn = (props: DrawnProps): ReactElement => {
    if (props.logo === null)
        return (
            <Fragment reason="external: a bank app">
                <svg
                    viewBox="0 0 28 28"
                    width={props.part === "list" ? PLACE * props.height : props.height}
                    height={props.height}
                    aria-hidden="true"
                    focusable="false"
                >
                    <path
                        d="M4 11l10-6 10 6zM6 11v10M11 11v10M17 11v10M22 11v10M4 23h20"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={2}
                    />
                </svg>
            </Fragment>
        )
    return <Mark {...props} logo={props.logo} />
}

/**
 * The logo of a bank the customer of the preview pays with, in its owner's shape and colours, from the owner's own file kept in
 * `statics/banks`. Fetched 2026-12-30: vietcombank.com.vn/apple-touch-icon.png, vietinbank.vn/images/logo.svg,
 * homepage.momocdn.net (the picture momo.vn names), cake.vn/cake-favicon.svg, techcombank.com (its search engine logo),
 * tpb.vn (logo-tpb.png), vpbank.com.vn (VPBank-final.svg), acb.com.vn/images/logo.svg, bidv.com.vn (bidv_200x200.png).
 * MB Bank refused the fetch, so mbbank.svg is its name in letters of our own. All marks belong to their banks and companies.
 * @brand-mark
 */
export const BankLogo = (props: BankLogoProps): ReactElement =>
    props.place === undefined ? (
        <Drawn {...props} />
    ) : (
        <Fragment reason="external: a bank app">
            <span className={props.place} aria-hidden="true">
                <Drawn {...props} />
            </span>
        </Fragment>
    )
