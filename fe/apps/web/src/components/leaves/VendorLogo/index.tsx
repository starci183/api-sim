import {
    BrandMark,
    CHANNEL_LOGOS,
    facebookLogo,
    telegramLogo,
    type IconSource,
    type IconSourceProps,
} from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { VendorId } from "@/modules/config"
import { DYNAMICS_ICON_PATH } from "@/modules/routes"

/** One logo as plain data. */
interface SepayLogo {
    readonly viewBox: string
    /** The brand's colour as published, six hex digits. */
    readonly hex: string
    readonly path: string
}

/** The logo of SePay as its owner drew it, in the form of the Grammar's own logo data, which has none for it. */
const SEPAY_LOGO: SepayLogo = {
    viewBox: "6 9 319 318",
    hex: "3E6AC8",
    path: [
        "M173.99,247.53c-2.33,1.97-4.69,3.14-6.92,4.51-3.88,2.38-7.82,4.65-11.67,7.08-1.92,1.21-3.75,1.35-5.9.7-26.23-7.93-49.97-20.56-71.28-37.74-29.57-23.83-51.5-53.39-66.36-88.29-.94-2.2-.47-2.93,1.63-3.77,13.34-5.31,26.63-10.73,39.9-16.22,1.85-.77,2.59-.63,3.41,1.34,8.84,21.31,19.9,41.4,33.56,60.01,18.96,25.83,41.42,47.91,69.09,64.42,2.33,1.39,4.69,2.73,7.07,4.03,2.37,1.29,4.78,2.51,7.47,3.92Z",
        "M78.61,149.93c.16-1.6.53-3.21,1.11-4.8,19.47-53.71,54.83-93.65,104.88-120.84,6.38-3.47,12.99-6.48,19.68-9.31,1.56-.66,2.15-.39,2.78,1.18,5.51,13.68,11.08,27.34,16.73,40.96.72,1.72.05,2.11-1.33,2.71-22.87,9.88-44.57,21.83-64.52,36.83-26.66,20.04-48.4,44.42-64.79,73.5-1.05,1.87-1.52,1.88-2.67.1-3.3-5.09-6.75-10.08-10.16-15.1-1.06-1.56-1.64-3.27-1.72-5.22Z",
        "M168.56,92.89c6.98-5.06,14.34-9.25,21.43-13.87,1.31-.85,2.59-.42,3.89.08,20.08,7.6,38.67,17.88,55.62,31.07,31.13,24.21,54.15,54.63,69.61,90.85.92,2.15.55,2.94-1.57,3.79-13.42,5.34-26.8,10.77-40.14,16.3-1.86.77-2.38.26-3.07-1.34-10.95-25.42-24.5-49.3-41.94-70.88-17.38-21.51-37.76-39.62-61.32-54.14-.68-.42-1.35-.85-2.02-1.29-.13-.08-.21-.24-.48-.56Z",
        "M249.16,179c2.19,3.87,4.28,7.53,6.35,11.2,2.23,3.96,4.38,7.98,6.69,11.89,1.61,2.72,1.64,5.25.25,8.13-9.98,20.62-22.45,39.54-38.05,56.37-22.08,23.81-48.49,41.35-78.17,54.21-1.91.83-2.69.57-3.48-1.42-5.32-13.33-10.74-26.63-16.23-39.88-.82-1.97-.63-2.77,1.44-3.65,23.84-10.14,46.27-22.74,66.77-38.64,20.62-15.99,38.33-34.72,53.06-56.26.39-.57.8-1.13,1.37-1.95Z",
        "M199.81,171.99c0,15.72-12.1,28.14-27.43,28.15-15.91,0-28.22-12.13-28.3-27.89-.07-15.59,12.3-28.02,27.9-28.02,15.52,0,27.82,12.27,27.82,27.76Z",
    ].join(""),
}

/** Haravan's own favicon, byte for byte (docs.haravan.com/img/favicon-haravan.png); the mark belongs to Haravan. */
const HARAVAN_ICON = [
    "iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAMAAABEpIrGAAACIlBMVEUAAAAAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oA",
    "V5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oA",
    "V5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oA",
    "V5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oA",
    "V5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oA",
    "V5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oA",
    "V5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oA",
    "V5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5oAV5qqFC7nAAAAtXRSTlMA",
    "AA1JVyYDbnlhijwtXQgRKUsSAQQZZDBBWS4WfGiCm7TJ477YddrdwPPpngIKD37v3rtgkanSuqRq9eCsCQv9/JXn1bLE+/7Mscvt",
    "o+tzraA68lP2n/e8PSCPsMZwNFBP03YaXM0+ccK1OTsU+CT56FSm+s8bbeVjIh9CiYMFljYq8bkomDfkIXp76la34hcdjoHU5q/O",
    "3EwYZuwyd3SnRgYOL3+uUWfR7oe2B1rWv43FyIuoLisVNQAAAgtJREFUOMtjYKAvYGRiZmFlZMQtz8bOwcnFjVsFIw8vHyM/iwAu",
    "FYxsgkKMwiKiYuISklLoahgZ+aRZuWVk5eQVFJWUVbbKoZvCyKiqpq6huRUMtNS3ajMy6uhK6zEiKdDfamC4FQ6MjE1MNVQ4kMxh",
    "NN6KDMzMQaSFMCPUdVKCvJZWyAqsbUCksi1UgZ2RvYOj09atzi6ubu4enl7uW7197Ldu9fVjg5ngv3VrgMrWrX6MgUH2LIzBbltD",
    "QsMcwiMioa5kZIzaujU6ZuvWWMY4p6B4xgS3rfY+iUnJKalpMAXpW7dmZIIUMGVl54AU5HLk8VjkF0RAfcFY6LDVuQikAMxLKC6R",
    "LC2ztldOSoD4kxFo9dZyeXegAukK2UrGCJmq6nAHpZpaJXmogjoppa1B9blABQ1B9sGMdY31TWH+fs1BPi1gBYyMVZElW4tbDYAK",
    "2tqLOkQ7rd09uuq7S3r4oAaIcDP1Av3ZB1TQnzVB1szdeuKkyVPkkmEBzcgfLCy/devUadNnMM6c5WXfrd2pPNtnjg48HhiT5wqX",
    "TY+ZF1gpJZNo7z2/K1orc8FCpOhmXGSaIN1RtdjYVGvrFIslS5Wal9mhJAdGxuVOisorVrqHpdavWj196Qw7jNSyZm2v2rr1ARu0",
    "N27a3LYGS5JkZGRK0Hecv2WVoLQw9gQLTJKllTP58GSJAQUAWVKslwdmGm4AAAAASUVORK5CYII=",
].join("")

/** The bag of Sapo's logo, its path unchanged (sapo.vn, Sapo-logo.svg); the mark belongs to Sapo. */
const SAPO_MARK = [
    "M35,21.4V8.2c0-3.6-2.9-6.5-6.5-6.5L8.8,4.9c-3.6,0-6.5,2.9-6.5,6.5v19.8c0,3.6,2.9,6.5,6.5,6.5h19.8 c3",
    ".6,0,6.5-2.9,6.5-6.5v-7.7c0-0.3,0-0.7,0-1C35,22.1,35,21.8,35,21.4z M27.4,33.4c-2.3,1.6-5.1,2.4-8.3,2",
    ".4c-4.7,0-9-1.7-12.9-5 l4.2-4.3c2.6,2.8,5.6,4.2,9,4.2c1.3,0,2.5-0.3,3.6-0.8c1.4-0.7,2.1-1.6,2.1-2.8c",
    "0-1.7-1.3-2.8-3.8-3.3l-3.5-0.7 c-3.1-0.6-5.4-1.3-6.9-2.3c-2.3-1.4-3.4-3.4-3.4-5.9c0-2.9,1.2-5.3,3.6-",
    "7c2.1-1.6,4.7-2.4,7.7-2.4c3.9,0,7.7,1.3,11.4,4l-3.5,4.3 c-2.5-2.1-5.1-3.2-7.7-3.2c-1.3,0-2.4,0.3-3.4",
    ",0.8c-1.2,0.7-1.9,1.6-1.9,2.8c0,1.5,1.3,2.6,3.8,3l6.2,1.2c5.1,0.9,7.6,3.5,7.6,7.6 C31.2,29.2,29.9,31",
    ".7,27.4,33.4z",
].join("")

/** The green of that bag as published, six hex digits. */
const SAPO_HEX = "0FD186"

/** Whose logo, and how large: 20 beside a name, 16 inside a line of text. */
type VendorLogoProps = {
    readonly vendor: VendorId
    /** The side of the square the logo stands in, in pixels; 20 when left out. */
    readonly size?: number
    /** What the Grammar's icon asks of a picture it draws, by which it finds its own; only `vendorLogoSources` hands it over. */
    readonly icon?: IconSourceProps
}

/** The grid of one logo and what stands on it. */
interface LogoDrawing {
    readonly viewBox: string
    readonly mark: ReactElement
}

/** A mark of the Grammar draws itself 16 wide, so a grid of 16 scales it to any size. */
const GRAMMAR_GRID = "0 0 16 16"

/** The two colours TikTok sets behind its black note, six hex digits each. */
const TIKTOK_COLORS = { cyan: "25F4EE", red: "FE2C55" } as const

/** Where the note and its two colours stand: the cyan up and to the left, the red down and to the right. */
const TIKTOK_SHIFT = {
    back: "translate(.6 .6) scale(.9)",
    front: "translate(1.8 1.8) scale(.9)",
    note: "translate(1.2 1.2) scale(.9)",
} as const

/** The grid and the shapes of each logo: the Grammar's own data, SePay from its owner, Zalo on the plate its owner puts it on. */
const LOGOS: Readonly<Record<VendorId, LogoDrawing>> = {
    sepay: { viewBox: SEPAY_LOGO.viewBox, mark: <path d={SEPAY_LOGO.path} fill={`#${SEPAY_LOGO.hex}`} /> },
    meta: { viewBox: GRAMMAR_GRID, mark: <BrandMark name={facebookLogo} /> },
    google: { viewBox: GRAMMAR_GRID, mark: <BrandMark name="google" /> },
    tiktok: {
        viewBox: "0 0 24 24",
        mark: (
            <>
                <path d={CHANNEL_LOGOS.tiktok.path} transform={TIKTOK_SHIFT.back} fill={`#${TIKTOK_COLORS.cyan}`} />
                <path d={CHANNEL_LOGOS.tiktok.path} transform={TIKTOK_SHIFT.front} fill={`#${TIKTOK_COLORS.red}`} />
                <path d={CHANNEL_LOGOS.tiktok.path} transform={TIKTOK_SHIFT.note} />
            </>
        ),
    },
    zalo: {
        viewBox: "0 0 24 24",
        mark: (
            <>
                <rect width="24" height="24" rx="6" fill="var(--grammar-channel-zalo)" />
                <path d={CHANNEL_LOGOS.zalo.path} transform="translate(2.4 2.4) scale(.8)" fill="var(--color-white)" />
            </>
        ),
    },
    telegram: { viewBox: GRAMMAR_GRID, mark: <BrandMark name={telegramLogo} /> },
    haravan: {
        viewBox: "0 0 32 32",
        mark: <image href={`data:image/png;base64,${HARAVAN_ICON}`} width="32" height="32" />,
    },
    sapo: { viewBox: "2.3 1.6 32.7 36.2", mark: <path d={SAPO_MARK} fill={`#${SAPO_HEX}`} /> },
    // Microsoft's own file, unchanged: its terms forbid cropping, turning or redrawing it and want the product name beside it.
    // Source: https://learn.microsoft.com/en-us/dynamics365/get-started/icons
    dynamics365: { viewBox: "0 0 96 96", mark: <image href={DYNAMICS_ICON_PATH} width="96" height="96" /> },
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
        color="var(--foreground)"
        aria-hidden="true"
        focusable="false"
        {...props.icon}
    >
        {LOGOS[props.vendor].mark}
    </svg>
)

/** Every icon a Grammar component draws itself stands at this size, and a logo among them does too. */
const ICON_SIZE = 16

/** The logo as the icon of a Grammar component that draws its icons itself, such as a place of the side bar. */
export const vendorLogoSources: Readonly<Record<VendorId, IconSource>> = {
    zalo: (icon) => <VendorLogo vendor="zalo" size={ICON_SIZE} icon={icon} />,
    meta: (icon) => <VendorLogo vendor="meta" size={ICON_SIZE} icon={icon} />,
    telegram: (icon) => <VendorLogo vendor="telegram" size={ICON_SIZE} icon={icon} />,
    haravan: (icon) => <VendorLogo vendor="haravan" size={ICON_SIZE} icon={icon} />,
    sapo: (icon) => <VendorLogo vendor="sapo" size={ICON_SIZE} icon={icon} />,
    tiktok: (icon) => <VendorLogo vendor="tiktok" size={ICON_SIZE} icon={icon} />,
    google: (icon) => <VendorLogo vendor="google" size={ICON_SIZE} icon={icon} />,
    sepay: (icon) => <VendorLogo vendor="sepay" size={ICON_SIZE} icon={icon} />,
    dynamics365: (icon) => <VendorLogo vendor="dynamics365" size={ICON_SIZE} icon={icon} />,
}
