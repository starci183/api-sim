import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { KiotVietGlyph } from "@/components/leaves/KiotVietGlyph"
import { KV } from "./classNames"

/** How many of a product are in the cart. */
type KiotVietStepperProps = { readonly quantity: number; readonly onChange: (quantity: number) => void }

/** The two buttons round a quantity. */
export const KiotVietStepper = (props: KiotVietStepperProps): ReactElement => (
    <Fragment reason="external: the simulated KiotViet app">
        <span className={KV.stepper}>
            <button
                type="button"
                className={KV.step}
                aria-label="-1"
                disabled={props.quantity <= 1}
                onClick={() => props.onChange(props.quantity - 1)}
            >
                <KiotVietGlyph name="minus" />
            </button>
            {props.quantity}
            <button
                type="button"
                className={KV.step}
                aria-label="+1"
                onClick={() => props.onChange(props.quantity + 1)}
            >
                <KiotVietGlyph name="plus" />
            </button>
        </span>
    </Fragment>
)
