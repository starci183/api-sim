import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { BankLogoData } from "@/modules/types"

/** The logo, where the pictures are served, which part of it, and how tall in points. */
type BankLogoProps = {
    readonly logo: BankLogoData
    readonly statics: string
    readonly part: "mark" | "full"
    readonly height: number
}

/**
 * The logo of a bank the customer of the preview pays with, in its owner's shape and colours, from the owner's own file kept in
 * `statics/banks`. Fetched 2026-12-30: vietcombank.com.vn/apple-touch-icon.png, vietinbank.vn/images/logo.svg,
 * homepage.momocdn.net (the picture momo.vn names), cake.vn/cake-favicon.svg, techcombank.com (its search engine logo),
 * tpb.vn (logo-tpb.png), vpbank.com.vn (VPBank-final.svg), acb.com.vn/images/logo.svg, bidv.com.vn (bidv_200x200.png).
 * MB Bank refused the fetch, so its name stands in words. All marks belong to their banks and companies.
 * @brand-mark
 */
export const BankLogo = (props: BankLogoProps): ReactElement => {
    const view = props.part === "full" ? props.logo.whole : props.logo.mark
    const [, , width = 1, height = 1] = view.split(" ").map(Number)
    return (
        <Fragment reason="external: a bank app">
            <svg
                viewBox={view}
                width={Math.round((props.height * width) / height)}
                height={props.height}
                aria-hidden="true"
                focusable="false"
            >
                <image
                    href={`${props.statics}/banks/${props.logo.file}`}
                    width={props.logo.width}
                    height={props.logo.height}
                />
            </svg>
        </Fragment>
    )
}
