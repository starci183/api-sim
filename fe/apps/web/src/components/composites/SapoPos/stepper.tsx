import { SapoIconButton, SAPO_UI, SapoGlyph } from "@/components/branches/SapoScreen"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"

interface SapoStepperProps {
    readonly quantity: number
    /** What the two buttons are called. */
    readonly less: string
    readonly more: string
    readonly onSet: (quantity: number) => void
}

/** How many, one less or one more. */
export const SapoStepper = (props: SapoStepperProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <span className={SAPO_UI.stepper}>
            <SapoIconButton
                label={props.less}
                icon={<SapoGlyph name="minus" size={16} />}
                onPress={() => props.onSet(Math.max(1, props.quantity - 1))}
            />
            <b>{props.quantity}</b>
            <SapoIconButton
                label={props.more}
                icon={<SapoGlyph name="plus" size={16} />}
                onPress={() => props.onSet(props.quantity + 1)}
            />
        </span>
    </Fragment>
)
