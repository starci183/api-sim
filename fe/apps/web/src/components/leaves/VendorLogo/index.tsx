// the types of an imported picture, which a fresh clone has no next-env.d.ts to bring
/// <reference types="next/image-types/global" />
import {
    BrandMark,
    CHANNEL_LOGOS,
    facebookLogo,
    telegramLogo,
    type IconSource,
    type IconSourceProps,
} from "@starci/grammar/common"
import type { ReactElement } from "react"
import { staticsUrl, type VendorId } from "@/modules/config"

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

/** A logo that is its owner's own file, kept unchanged in `statics/vendors`: the file and the side of its square. */
const fileLogo = (file: string, side: number): LogoDrawing => ({
    viewBox: `0 0 ${side} ${side}`,
    mark: <image href={`${staticsUrl()}/vendors/${file}`} width={side} height={side} />,
})

/** The grid and the shapes of each logo: the Grammar's own data, an owner's own file, Zalo on the plate its owner puts it on. */
const LOGOS: Readonly<Record<VendorId, LogoDrawing>> = {
    // The logo of SePay as its owner drew it, its path and its blue unchanged; the mark belongs to SePay.
    sepay: fileLogo("sepay.svg", 24),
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
    // KiotViet's own square mark, copied unchanged from the company's CDN
    // (cdn-kvweb.kiotviet.vn/kiotviet-website/wp-content/uploads/2022/11/favicon-128.png); it belongs to its owner.
    kiotviet: fileLogo("kiotviet.png", 128),
    // The mark belongs to Haravan. Source: https://docs.haravan.com/img/favicon-haravan.png
    haravan: fileLogo("haravan.png", 32),
    // The bag of Sapo's logo, its path and its green unchanged (sapo.vn, Sapo-logo.svg); the mark belongs to Sapo.
    sapo: fileLogo("sapo.svg", 36),
    // The mark belongs to Agoda. Source: https://www.agoda.com/favicon.ico
    agoda: fileLogo("agoda.png", 24),
    // Expedia's own file is not in the repository yet: a plain building stands for the property and imitates no mark.
    expedia: {
        viewBox: "0 0 24 24",
        mark: <path d="M4 21V3h12v7h4v11h-6v-4h-4v4zM7 6v2h2V6zm4 0v2h2V6zm-4 5v2h2v-2zm4 0v2h2v-2z" />,
    },
    // The mark belongs to Booking.com. Source: https://developers.booking.com/content-assets/favicon-67b012e63946c0c7.png
    booking: fileLogo("booking.png", 24),
    // The mark belongs to Traveloka. Source: https://www.traveloka.com/favicon.ico
    traveloka: fileLogo("traveloka.png", 24),
    // The mark belongs to Trip.com. Source: https://vn.trip.com/favicon64.png
    trip: fileLogo("trip.png", 24),
    // https://amis.misa.vn/wp-content/uploads/2020/12/favicon.ico
    misa: fileLogo("misa-amis.png", 16),
    // https://ezcloud.vn/wp-content/uploads/2020/08/cropped-ezcloud-thay-doi-logo-2-192x192.jpg
    ezcloud: fileLogo("ezcloud.jpg", 16),
    // https://ipos.vn/wp-content/uploads/2025/08/cropped-cropped-ipos-favicon-192x192.png
    ipos: fileLogo("ipos.png", 16),
    // Microsoft's own file, unchanged: its terms forbid cropping, turning or redrawing it and want the product name beside it.
    // Source: https://learn.microsoft.com/en-us/dynamics365/get-started/icons
    dynamics365: fileLogo("dynamics365.svg", 96),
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
    kiotviet: (icon) => <VendorLogo vendor="kiotviet" size={ICON_SIZE} icon={icon} />,
    agoda: (icon) => <VendorLogo vendor="agoda" size={ICON_SIZE} icon={icon} />,
    expedia: (icon) => <VendorLogo vendor="expedia" size={ICON_SIZE} icon={icon} />,
    booking: (icon) => <VendorLogo vendor="booking" size={ICON_SIZE} icon={icon} />,
    traveloka: (icon) => <VendorLogo vendor="traveloka" size={ICON_SIZE} icon={icon} />,
    trip: (icon) => <VendorLogo vendor="trip" size={ICON_SIZE} icon={icon} />,
    sepay: (icon) => <VendorLogo vendor="sepay" size={ICON_SIZE} icon={icon} />,
    misa: (icon) => <VendorLogo vendor="misa" size={ICON_SIZE} icon={icon} />,
    ezcloud: (icon) => <VendorLogo vendor="ezcloud" size={ICON_SIZE} icon={icon} />,
    ipos: (icon) => <VendorLogo vendor="ipos" size={ICON_SIZE} icon={icon} />,
    dynamics365: (icon) => <VendorLogo vendor="dynamics365" size={ICON_SIZE} icon={icon} />,
}
