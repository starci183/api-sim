import { BrandMark, CHANNEL_LOGOS, facebookLogo, tiktokLogo, type IconSource } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { VendorId } from "@/modules/config"
import { SEPAY_LOGO } from "./sepay"

/** Whose logo, and how large: 20 beside a name, 16 inside a line of text. */
type VendorLogoProps = {
    readonly vendor: VendorId
    /** The side of the square the logo stands in, in pixels; 20 when left out. */
    readonly size?: number
}

/** The grid of one logo and what stands on it. */
interface LogoDrawing {
    readonly viewBox: string
    readonly mark: ReactElement
}

/** A mark of the Grammar draws itself 16 wide, so a grid of 16 scales it to any size. */
const GRAMMAR_GRID = "0 0 16 16"

/** The grid and the shapes of each logo: the Grammar's own data, SePay from its owner, Zalo on the plate its owner puts it on. */
const LOGOS: Readonly<Record<VendorId, LogoDrawing>> = {
    sepay: { viewBox: SEPAY_LOGO.viewBox, mark: <path d={SEPAY_LOGO.path} fill={`#${SEPAY_LOGO.hex}`} /> },
    meta: { viewBox: GRAMMAR_GRID, mark: <BrandMark name={facebookLogo} /> },
    google: { viewBox: GRAMMAR_GRID, mark: <BrandMark name="google" /> },
    tiktok: { viewBox: GRAMMAR_GRID, mark: <BrandMark name={tiktokLogo} /> },
    zalo: {
        viewBox: "0 0 24 24",
        mark: (
            <>
                <rect width="24" height="24" rx="6" fill="var(--grammar-channel-zalo)" />
                <path d={CHANNEL_LOGOS.zalo.path} transform="translate(2.4 2.4) scale(.8)" fill="var(--color-white)" />
            </>
        ),
    },
}

/**
 * The logo of a simulated vendor, in its owner's shape and colours. It only says which vendor is meant, so it always stands beside the
 * vendor's name and a screen reader skips it.
 * @brand-mark
 */
export const VendorLogo = (props: VendorLogoProps): ReactElement => (
    <svg
        viewBox={LOGOS[props.vendor].viewBox}
        width={props.size ?? 20}
        height={props.size ?? 20}
        fill="currentColor"
        aria-hidden="true"
        focusable="false"
    >
        {LOGOS[props.vendor].mark}
    </svg>
)

/** The logo as the icon of a Grammar component that draws its icons itself, such as a place of the side bar. */
export const vendorLogoSources: Readonly<Record<VendorId, IconSource>> = {
    sepay: () => <VendorLogo vendor="sepay" />,
    meta: () => <VendorLogo vendor="meta" />,
    google: () => <VendorLogo vendor="google" />,
    tiktok: () => <VendorLogo vendor="tiktok" />,
    zalo: () => <VendorLogo vendor="zalo" />,
}
