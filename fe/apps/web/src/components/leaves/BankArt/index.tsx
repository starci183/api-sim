import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"

/** What a small picture shows. */
export type BankArtName = "phone" | "shop" | "video" | "coins" | "code"

/** The picture to draw and the class of the place it stands in. */
type BankArtProps = { readonly name: BankArtName; readonly place: string }

/** One shape of a drawing: its path, how strong its ink is, and whether it is a line in place of a fill. */
type Shape = readonly [path: string, ink: number, isLine?: boolean]

/* Our own flat drawings, on a field 70 wide and 56 high. */
const DRAWINGS: Readonly<Record<BankArtName, ReadonlyArray<Shape>>> = {
    phone: [
        ["M24 10a6 6 0 0 1 6-6h16a6 6 0 0 1 6 6v36a6 6 0 0 1-6 6H30a6 6 0 0 1-6-6z", 0.25],
        ["M28 10h20v30H28z", 0.45],
        ["M8 24a18 18 0 0 1 0 16M15 20a26 26 0 0 1 0 24", 1, true],
        ["M38 43.5a2.5 2.5 0 1 1-.1 0z", 1],
    ],
    shop: [
        ["M12 24h46v28H12z", 0.25],
        ["M8 14h54l-4 12H12z", 1],
        ["M20 32h12v20H20z", 0.6],
        ["M38 32h14v10H38z", 0.45],
    ],
    video: [
        ["M6 19a7 7 0 0 1 7-7h30a7 7 0 0 1 7 7v20a7 7 0 0 1-7 7H13a7 7 0 0 1-7-7z", 0.25],
        ["M50 24l14-8v26l-14-8z", 0.6],
        ["M28 17a7 7 0 1 1-.1 0zM15 46c1-9 7-13 13-13s12 4 13 13z", 1],
    ],
    coins: [
        ["M8 44a16 6 0 1 0 32 0a16 6 0 1 0-32 0z", 0.3],
        ["M8 35a16 6 0 1 0 32 0a16 6 0 1 0-32 0z", 0.55],
        ["M8 26a16 6 0 1 0 32 0a16 6 0 1 0-32 0z", 1],
        ["M38 22a14 14 0 1 0 28 0a14 14 0 1 0-28 0z", 0.45],
        ["M52 15v14M45 22h14", 1, true],
    ],
    code: [
        ["M14 16a8 8 0 0 1 8-8h26a8 8 0 0 1 8 8v26a8 8 0 0 1-8 8H22a8 8 0 0 1-8-8z", 0.22],
        ["M20 14h12v12H20zM38 14h12v12H38zM20 32h12v12H20zM38 32h5v5h-5zM45 39h5v5h-5z", 1],
        ["M6 16V4h12M64 16V4H52M6 40v12h12M64 40v12H52", 1, true],
    ],
}

/** A small drawing of our own on a card of a bank's home, where the app shows its own art. */
export const BankArt = (props: BankArtProps): ReactElement => (
    <Fragment reason="external: a bank app">
        <svg className={props.place} viewBox="0 0 70 56" aria-hidden="true">
            {DRAWINGS[props.name].map(([path, ink, isLine]) => (
                <path
                    key={path}
                    d={path}
                    opacity={ink}
                    fill={isLine === true ? "none" : "currentColor"}
                    stroke={isLine === true ? "currentColor" : "none"}
                    strokeWidth="3"
                />
            ))}
        </svg>
    </Fragment>
)
